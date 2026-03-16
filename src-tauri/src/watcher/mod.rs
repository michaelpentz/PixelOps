pub mod debouncer;

use std::collections::HashMap;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::time::SystemTime;

use tauri::{AppHandle, Emitter};

use crate::parser::claude::parse_claude_line;

// ─── helpers ────────────────────────────────────────────────────────────────

/// Resolve `~/.claude/projects/` cross-platform.
fn claude_projects_dir() -> Option<PathBuf> {
    let home = dirs::home_dir()?;
    Some(home.join(".claude").join("projects"))
}

/// Derive a human-readable agent-id from a session file path.
///
/// Main session:  `projects/Foo/abc123.jsonl`        → `"main"`
/// Subagent:      `projects/Foo/abc123/subagents/agent-xyz.jsonl` → `"agent-xyz"`
fn agent_id_from_path(path: &Path, main_session: Option<&Path>) -> String {
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("unknown");

    // If this path matches the main session file, call it "main"
    if let Some(main) = main_session {
        if path == main {
            return "main".to_string();
        }
    }

    // Subagent files are named agent-<id>.jsonl — use the stem directly
    stem.to_string()
}

/// Walk `dir` recursively and return the `.jsonl` file with the most recent
/// modification time, skipping files inside `subagents/` directories.
fn most_recently_modified_jsonl(dir: &Path) -> Option<PathBuf> {
    let mut best: Option<(PathBuf, SystemTime)> = None;

    fn walk(dir: &Path, best: &mut Option<(PathBuf, SystemTime)>, skip_subagents: bool) {
        let entries = match std::fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return,
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                // Skip subagents dirs when looking for the main session
                let dirname = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
                if skip_subagents && dirname == "subagents" {
                    continue;
                }
                walk(&path, best, skip_subagents);
            } else if path.extension().and_then(|e| e.to_str()) == Some("jsonl") {
                if let Ok(meta) = entry.metadata() {
                    if let Ok(modified) = meta.modified() {
                        let better = match best {
                            None => true,
                            Some((_, t)) => modified > *t,
                        };
                        if better {
                            *best = Some((path, modified));
                        }
                    }
                }
            }
        }
    }

    walk(dir, &mut best, true);
    best.map(|(p, _)| p)
}

/// Find all `.jsonl` files in the `subagents/` directory that is a sibling
/// directory of the main session file's session directory.
///
/// e.g. main = `projects/Foo/abc123.jsonl`
///      session dir = `projects/Foo/abc123/`
///      subagent dir = `projects/Foo/abc123/subagents/`
fn find_subagent_files(main_session: &Path) -> Vec<PathBuf> {
    let stem = match main_session.file_stem() {
        Some(s) => s,
        None => return vec![],
    };
    let parent = match main_session.parent() {
        Some(p) => p,
        None => return vec![],
    };
    let subagents_dir = parent.join(stem).join("subagents");
    if !subagents_dir.is_dir() {
        return vec![];
    }

    let mut files = vec![];
    if let Ok(entries) = std::fs::read_dir(&subagents_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("jsonl") {
                files.push(path);
            }
        }
    }
    files
}

// ─── tail ────────────────────────────────────────────────────────────────────

/// Open a file with shared read access (important on Windows where the
/// Claude CLI holds the file open for writing).
#[cfg(target_os = "windows")]
fn open_shared(path: &Path) -> std::io::Result<File> {
    use std::os::windows::fs::OpenOptionsExt;
    std::fs::OpenOptions::new()
        .read(true)
        // FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE
        .share_mode(0x00000001 | 0x00000002 | 0x00000004)
        .open(path)
}

#[cfg(not(target_os = "windows"))]
fn open_shared(path: &Path) -> std::io::Result<File> {
    File::open(path)
}

/// Read all new bytes from `path` starting at `byte_pos`, update `byte_pos`,
/// and return complete lines.
fn read_new_lines(path: &Path, byte_pos: &mut u64) -> Vec<String> {
    let mut file = match open_shared(path) {
        Ok(f) => f,
        Err(_) => return vec![],
    };

    let file_len = file.metadata().map(|m| m.len()).unwrap_or(0);
    if file_len < *byte_pos {
        *byte_pos = 0; // File truncated / rotated
    }
    if file_len == *byte_pos {
        return vec![]; // No new data
    }

    if file.seek(SeekFrom::Start(*byte_pos)).is_err() {
        return vec![];
    }

    let mut buf = String::new();
    if file.read_to_string(&mut buf).is_err() {
        return vec![];
    }

    *byte_pos += buf.len() as u64;

    buf.lines()
        .filter(|l| !l.trim().is_empty())
        .map(|l| l.to_string())
        .collect()
}

/// Tail a single file: read new lines, parse each, emit events.
/// Tracks active external CLI agents and emits idle events when they finish.
fn tail_and_emit(
    path: &Path,
    agent_id: &str,
    positions: &mut HashMap<PathBuf, u64>,
    active_external: &mut Vec<String>,
    app: &AppHandle,
) {
    use crate::parser::types::{AgentEvent, AgentModel, AgentStatus, StationId};

    let pos = positions.entry(path.to_path_buf()).or_insert(0);
    let lines = read_new_lines(path, pos);

    if !lines.is_empty() {
        eprintln!("[watcher] Read {} new lines from {:?} (agent={})", lines.len(), path, agent_id);
    }

    for line in lines {
        let events = parse_claude_line(&line, agent_id);
        for event in &events {
            // Track external CLI agents that become active
            let ext_ids = ["codex-cli", "gemini-cli", "external-cli"];
            if ext_ids.contains(&event.agent_id.as_str())
                && event.status != AgentStatus::Idle
            {
                if !active_external.contains(&event.agent_id) {
                    active_external.push(event.agent_id.clone());
                }
            }

            if let Err(e) = app.emit("agent-event", event) {
                eprintln!("[watcher] Failed to emit event: {e}");
            }
        }

        // If this was a tool_result (main agent goes to Reviewing) and we have
        // active external agents, emit idle events for them — the bash finished.
        if !active_external.is_empty() {
            let is_result = events.iter().any(|e| {
                e.agent_id == agent_id && e.status == AgentStatus::Reviewing
            });
            if is_result {
                for ext_id in active_external.drain(..) {
                    let idle_event = AgentEvent {
                        timestamp: chrono::Utc::now(),
                        agent_id: ext_id,
                        model: AgentModel::Sonnet46, // will be preserved by frontend
                        status: AgentStatus::Idle,
                        station: StationId::Command,
                        boost: None,
                        message: Some("Done".to_string()),
                        tool_call: None,
                        files_changed: vec![],
                        bash_command: None,
                        integration: None,
                        mcp_server: None,
                        tokens_used: 0,
                        skill_active: None,
                        extension_active: None,
                    };
                    let _ = app.emit("agent-event", &idle_event);
                }
            }
        }
    }
}

// ─── public entry point ───────────────────────────────────────────────────────

/// Start the background file watcher on `~/.claude/projects/`.
/// Uses a simple polling loop (2s interval) that's reliable on Windows.
///
/// Tails both the main session file AND any subagent files in the
/// session's `subagents/` directory.
pub async fn start_watcher(app: AppHandle) -> Result<(), String> {
    let projects_dir = claude_projects_dir()
        .ok_or_else(|| "Cannot resolve home directory".to_string())?;

    std::fs::create_dir_all(&projects_dir)
        .map_err(|e| format!("Cannot create ~/.claude/projects/: {e}"))?;

    eprintln!("[watcher] Watching {:?}", projects_dir);

    tokio::spawn(async move {
        let mut positions: HashMap<PathBuf, u64> = HashMap::new();
        let mut active_session: Option<PathBuf> = None;
        let mut known_subagents: Vec<PathBuf> = vec![];
        let mut active_external: Vec<String> = vec![];

        // Seed the active session — start from byte 0 so we replay the
        // full session and the dashboard shows the current agent state.
        if let Some(path) = most_recently_modified_jsonl(&projects_dir) {
            eprintln!("[watcher] Initial active session: {:?}", path);
            positions.insert(path.clone(), 0);
            active_session = Some(path.clone());

            // Also seed any existing subagent files
            let subs = find_subagent_files(&path);
            for sub in &subs {
                eprintln!("[watcher] Initial subagent: {:?}", sub);
                positions.insert(sub.clone(), 0);
            }
            known_subagents = subs;
        }

        loop {
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;

            // Check for a newer main session
            if let Some(newest) = most_recently_modified_jsonl(&projects_dir) {
                if active_session.as_ref() != Some(&newest) {
                    eprintln!("[watcher] Session changed to: {:?}", newest);
                    positions.insert(newest.clone(), 0);
                    active_session = Some(newest.clone());
                    // Reset subagents for new session
                    let subs = find_subagent_files(&newest);
                    for sub in &subs {
                        positions.entry(sub.clone()).or_insert(0);
                    }
                    known_subagents = subs;
                }
            }

            let main_path = match &active_session {
                Some(p) => p.clone(),
                None => continue,
            };

            // Tail the main session
            let main_id = agent_id_from_path(&main_path, Some(&main_path));
            tail_and_emit(&main_path, &main_id, &mut positions, &mut active_external, &app);

            // Discover new subagent files that may have appeared
            let current_subs = find_subagent_files(&main_path);
            for sub in &current_subs {
                if !known_subagents.contains(sub) {
                    eprintln!("[watcher] New subagent discovered: {:?}", sub);
                    positions.insert(sub.clone(), 0);
                    known_subagents.push(sub.clone());
                }
            }

            // Tail all known subagent files
            for sub_path in &known_subagents {
                let sub_id = agent_id_from_path(sub_path, Some(&main_path));
                tail_and_emit(sub_path, &sub_id, &mut positions, &mut active_external, &app);
            }
        }
    });

    Ok(())
}

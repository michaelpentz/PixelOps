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

/// Return the agent-id derived from a session file path.
fn agent_id_from_path(path: &Path) -> String {
    let project = path
        .parent()
        .and_then(|p| p.file_name())
        .and_then(|n| n.to_str())
        .unwrap_or("unknown");
    let session = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("session");
    format!("{}/{}", project, session)
}

/// Walk `dir` recursively and return the `.jsonl` file with the most recent
/// modification time, or `None` if the directory does not exist / is empty.
fn most_recently_modified_jsonl(dir: &Path) -> Option<PathBuf> {
    let mut best: Option<(PathBuf, SystemTime)> = None;

    fn walk(dir: &Path, best: &mut Option<(PathBuf, SystemTime)>) {
        let entries = match std::fs::read_dir(dir) {
            Ok(e) => e,
            Err(_) => return,
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                walk(&path, best);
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

    walk(dir, &mut best);
    best.map(|(p, _)| p)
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

// ─── public entry point ───────────────────────────────────────────────────────

/// Start the background file watcher on `~/.claude/projects/`.
/// Uses a simple polling loop (2s interval) that's reliable on Windows.
pub async fn start_watcher(app: AppHandle) -> Result<(), String> {
    let projects_dir = claude_projects_dir()
        .ok_or_else(|| "Cannot resolve home directory".to_string())?;

    std::fs::create_dir_all(&projects_dir)
        .map_err(|e| format!("Cannot create ~/.claude/projects/: {e}"))?;

    eprintln!("[watcher] Watching {:?}", projects_dir);

    tokio::spawn(async move {
        let mut positions: HashMap<PathBuf, u64> = HashMap::new();
        let mut active_session: Option<PathBuf> = None;

        // Seed the active session
        if let Some(path) = most_recently_modified_jsonl(&projects_dir) {
            eprintln!("[watcher] Initial active session: {:?}", path);
            let end = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            positions.insert(path.clone(), end);
            active_session = Some(path);
        }

        loop {
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;

            // Check for a newer session
            if let Some(newest) = most_recently_modified_jsonl(&projects_dir) {
                if active_session.as_ref() != Some(&newest) {
                    eprintln!("[watcher] Session changed to: {:?}", newest);
                    let end = std::fs::metadata(&newest).map(|m| m.len()).unwrap_or(0);
                    positions.insert(newest.clone(), end);
                    active_session = Some(newest);
                }
            }

            // Tail the active session
            let path = match &active_session {
                Some(p) => p.clone(),
                None => continue,
            };

            let pos = positions.entry(path.clone()).or_insert(0);
            let agent_id = agent_id_from_path(&path);
            let lines = read_new_lines(&path, pos);

            if !lines.is_empty() {
                eprintln!("[watcher] Read {} new lines from {:?}", lines.len(), path);
            }

            for line in lines {
                if let Some(event) = parse_claude_line(&line, &agent_id) {
                    if let Err(e) = app.emit("agent-event", &event) {
                        eprintln!("[watcher] Failed to emit event: {e}");
                    }
                }
            }
        }
    });

    Ok(())
}

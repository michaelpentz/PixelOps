use chrono::Utc;
use crate::parser::types::{
    AgentEvent, AgentModel, AgentStatus, BoostMode, FileChange, StationId,
};

/// Parse a `codex exec ...` bash command captured from Claude's bash tool_use entries.
/// Returns an `AgentEvent` describing the Codex sub-agent invocation, or `None` if
/// the command is not a recognisable Codex invocation.
pub fn parse_codex_invocation(bash_command: &str, stdout: Option<&str>) -> Option<AgentEvent> {
    let trimmed = bash_command.trim();

    // Must start with "codex" (allow "codex exec" or bare "codex ...")
    if !trimmed.starts_with("codex") {
        return None;
    }

    // ---------- extract prompt / task ----------
    let prompt = extract_quoted_arg(trimmed, "--prompt")
        .or_else(|| extract_quoted_arg(trimmed, "-p"))
        .or_else(|| extract_positional_prompt(trimmed));

    // ---------- reasoning-effort flag ----------
    let reasoning_effort = extract_flag_value(trimmed, "--reasoning-effort")
        .or_else(|| extract_flag_value(trimmed, "-r"));

    // ---------- model flag ----------
    let model_str = extract_flag_value(trimmed, "--model")
        .or_else(|| extract_flag_value(trimmed, "-m"));

    let model = map_codex_model(model_str.as_deref());

    // ---------- boost mode from reasoning-effort ----------
    let boost = reasoning_effort.as_deref().and_then(map_codex_reasoning);

    // ---------- station: CodeBench if stdout has file paths/diffs, else Terminal ----------
    let files_changed = collect_file_changes(stdout);
    let station = if !files_changed.is_empty() {
        StationId::CodeBench
    } else {
        StationId::Terminal
    };

    let message = prompt
        .clone()
        .map(|p| format!("codex: {p}"))
        .or_else(|| Some("codex invocation".to_string()));

    Some(AgentEvent {
        timestamp: Utc::now(),
        agent_id: "codex".to_string(),
        model,
        status: AgentStatus::Coding,
        station,
        boost,
        message,
        tool_call: Some("bash".to_string()),
        files_changed,
        bash_command: Some(bash_command.to_string()),
        integration: None,
        mcp_server: None,
        tokens_used: 0,
        skill_active: None,
        extension_active: None,
    })
}

/// Keep the old signature present so existing `mod` compilation still works.
/// Delegates to `parse_codex_invocation` when the line looks like a bash command.
pub fn parse_codex_line(line: &str, agent_id: &str) -> Option<AgentEvent> {
    let mut event = parse_codex_invocation(line, None)?;
    event.agent_id = agent_id.to_string();
    Some(event)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// Extract the value of a named flag such as `--model gpt-4o` or `--model=gpt-4o`.
fn extract_flag_value(cmd: &str, flag: &str) -> Option<String> {
    // --flag=value
    let eq_prefix = format!("{flag}=");
    if let Some(rest) = cmd.find(&eq_prefix).map(|i| &cmd[i + eq_prefix.len()..]) {
        let value: String = rest.split_whitespace().next()?.to_string();
        return Some(strip_quotes(&value));
    }
    // --flag value
    let space_prefix = format!("{flag} ");
    if let Some(rest) = cmd.find(&space_prefix).map(|i| &cmd[i + space_prefix.len()..]) {
        let value: String = rest.split_whitespace().next()?.to_string();
        return Some(strip_quotes(&value));
    }
    None
}

/// Extract a quoted argument: `--prompt "..."` or `-p "..."`.
fn extract_quoted_arg(cmd: &str, flag: &str) -> Option<String> {
    let pattern = format!("{flag} ");
    let start = cmd.find(&pattern)? + pattern.len();
    let rest = &cmd[start..];
    if rest.starts_with('"') {
        let end = rest[1..].find('"')? + 1;
        return Some(rest[1..end].to_string());
    }
    if rest.starts_with('\'') {
        let end = rest[1..].find('\'')? + 1;
        return Some(rest[1..end].to_string());
    }
    None
}

/// Fall back: grab everything after `codex exec` or after the first bare word.
fn extract_positional_prompt(cmd: &str) -> Option<String> {
    // "codex exec <prompt>" — take the rest after "exec"
    if let Some(rest) = cmd.strip_prefix("codex exec ") {
        let text = strip_quotes(rest.trim());
        if !text.is_empty() {
            return Some(text);
        }
    }
    None
}

fn strip_quotes(s: &str) -> String {
    let s = s.trim();
    if (s.starts_with('"') && s.ends_with('"')) || (s.starts_with('\'') && s.ends_with('\'')) {
        s[1..s.len() - 1].to_string()
    } else {
        s.to_string()
    }
}

/// Map a model string to an `AgentModel` variant.
fn map_codex_model(model: Option<&str>) -> AgentModel {
    match model {
        Some(m) if m.contains("gpt-5") && m.contains("fast") => AgentModel::Gpt54Fast,
        Some(m) if m.contains("gpt-5") => AgentModel::Gpt54,
        Some(m) if m.contains("gpt-4.1-codex-max") || m.contains("codex-max") => {
            AgentModel::Gpt51CodexMax
        }
        Some(m) if m.contains("gpt-4.1-codex-mini") || m.contains("codex-mini") => {
            AgentModel::Gpt51CodexMini
        }
        Some(m) if m.contains("gpt-4.1") || m.contains("codex") => AgentModel::Gpt53Codex,
        Some(m) if m.contains("gpt-4") => AgentModel::Gpt52Codex,
        Some(m) if m.contains("mini") => AgentModel::Gpt5Mini,
        // Default Codex CLI model
        _ => AgentModel::Gpt54,
    }
}

/// Map a `--reasoning-effort` value to a `BoostMode`.
fn map_codex_reasoning(effort: &str) -> Option<BoostMode> {
    match effort.to_lowercase().as_str() {
        "none" => Some(BoostMode::ReasoningNone),
        "low" => Some(BoostMode::ReasoningLow),
        "medium" | "med" => Some(BoostMode::ReasoningMedium),
        "high" => Some(BoostMode::ReasoningHigh),
        "xhigh" | "extra-high" | "x-high" => Some(BoostMode::ReasoningXHigh),
        _ => None,
    }
}

/// Scan stdout for file paths or diff markers and create `FileChange` entries.
fn collect_file_changes(stdout: Option<&str>) -> Vec<FileChange> {
    let stdout = match stdout {
        Some(s) if !s.is_empty() => s,
        _ => return vec![],
    };

    let mut changes: Vec<FileChange> = Vec::new();

    for line in stdout.lines() {
        // Unified diff: "+++ b/path/to/file.rs"
        if let Some(path) = line.strip_prefix("+++ b/") {
            let path = path.trim().to_string();
            let language = detect_language(&path);
            // Count added lines (lines starting with '+' but not '+++')
            let lines_added = stdout
                .lines()
                .filter(|l| l.starts_with('+') && !l.starts_with("+++"))
                .count() as u32;
            changes.push(FileChange {
                path,
                lines_added,
                language,
            });
            continue;
        }

        // Simple "wrote <path>" or "modified <path>" style output
        let lower = line.to_lowercase();
        if lower.starts_with("wrote ") || lower.starts_with("modified ") || lower.starts_with("created ") {
            let path = line
                .split_whitespace()
                .nth(1)
                .unwrap_or("")
                .trim_matches(|c| c == '\'' || c == '"')
                .to_string();
            if !path.is_empty() && path.contains('.') {
                let language = detect_language(&path);
                changes.push(FileChange {
                    path,
                    lines_added: 0,
                    language,
                });
            }
        }
    }

    changes
}

fn detect_language(path: &str) -> String {
    let ext = path.rsplit('.').next().unwrap_or("").to_lowercase();
    match ext.as_str() {
        "rs" => "rust",
        "ts" | "tsx" => "typescript",
        "js" | "jsx" => "javascript",
        "py" => "python",
        "go" => "go",
        "java" => "java",
        "cs" => "csharp",
        "cpp" | "cc" | "cxx" => "cpp",
        "c" => "c",
        "md" => "markdown",
        "json" => "json",
        "toml" => "toml",
        "yaml" | "yml" => "yaml",
        _ => "text",
    }
    .to_string()
}

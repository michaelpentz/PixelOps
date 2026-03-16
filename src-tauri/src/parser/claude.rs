use chrono::{DateTime, Utc};
use serde_json::Value;

use crate::parser::types::{AgentEvent, AgentModel, AgentStatus, BoostMode, FileChange, StationId};

// ---------------------------------------------------------------------------
// Claude Code JSONL format overview
// ---------------------------------------------------------------------------
// Each line in a Claude Code session file is a JSON object with at minimum:
//   { "type": "<entry_type>", "timestamp": "<ISO-8601>", ... }
//
// Known entry types:
//
//   "human"
//     { "type": "human", "message": { "role": "user", "content": [ ... ] }, "timestamp": "..." }
//     content items may be { "type": "text", "text": "..." } or image blocks.
//
//   "assistant"
//     { "type": "assistant", "message": { "id": "...", "model": "claude-...", "content": [ ... ],
//       "usage": { "input_tokens": N, "output_tokens": N } }, "timestamp": "..." }
//     content items:
//       { "type": "text",     "text": "..." }
//       { "type": "thinking", "thinking": "..." }
//       { "type": "tool_use", "id": "...", "name": "<tool>", "input": { ... } }
//
//   "tool_result"
//     { "type": "tool_result", "tool_use_id": "...", "content": [ ... ], "timestamp": "..." }
//     (sometimes top-level "content" is a string, sometimes an array)
//
// Some sessions also emit lightweight status entries:
//   { "type": "system", ... }  — ignored / mapped to Idle
// ---------------------------------------------------------------------------

/// Parse a single JSONL line from a Claude Code session log.
/// Returns None for malformed lines or lines that don't produce a meaningful event.
pub fn parse_claude_line(line: &str, agent_id: &str) -> Vec<AgentEvent> {
    let line = line.trim();
    if line.is_empty() {
        return vec![];
    }

    let value: Value = match serde_json::from_str(line) {
        Ok(v) => v,
        Err(_) => return vec![],
    };

    let entry_type = match value.get("type").and_then(|v| v.as_str()) {
        Some(t) => t,
        None => return vec![],
    };

    // Parse timestamp – fall back to now if absent / malformed.
    let timestamp: DateTime<Utc> = value
        .get("timestamp")
        .and_then(|v| v.as_str())
        .and_then(|s| s.parse::<DateTime<Utc>>().ok())
        .unwrap_or_else(Utc::now);

    match entry_type {
        // ------------------------------------------------------------------ human/user turn
        "human" | "user" => {
            // Check if this is actually a tool_result wrapped in a user message
            if let Some(content) = value.get("message").and_then(|m| m.get("content")).and_then(|c| c.as_array()) {
                for block in content {
                    if block.get("type").and_then(|v| v.as_str()) == Some("tool_result") {
                        let content_text = block.get("content").and_then(|c| {
                            if let Some(s) = c.as_str() { return Some(s.to_string()); }
                            if let Some(arr) = c.as_array() {
                                for item in arr {
                                    if item.get("type").and_then(|v| v.as_str()) == Some("text") {
                                        return item.get("text").and_then(|v| v.as_str()).map(|s| s.to_string());
                                    }
                                }
                            }
                            None
                        });
                        let message = content_text.as_deref().map(|t| truncate_bubble(t, 60));
                        return vec![AgentEvent {
                            timestamp,
                            agent_id: agent_id.to_string(),
                            model: AgentModel::Sonnet46,
                            status: AgentStatus::Reviewing,
                            station: StationId::Command,
                            boost: None,
                            message,
                            tool_call: None,
                            files_changed: vec![],
                            bash_command: None,
                            integration: None,
                            mcp_server: None,
                            tokens_used: 0,
                            skill_active: None,
                            extension_active: None,
                        }];
                    }
                }
            }
            // Otherwise it's a regular user message
            let content_text = extract_human_text(&value);
            let message = content_text
                .as_deref()
                .map(|t| truncate_bubble(t, 60));

            vec![AgentEvent {
                timestamp,
                agent_id: agent_id.to_string(),
                model: AgentModel::Sonnet46,
                status: AgentStatus::Idle,
                station: StationId::Command,
                boost: None,
                message,
                tool_call: None,
                files_changed: vec![],
                bash_command: None,
                integration: None,
                mcp_server: None,
                tokens_used: 0,
                skill_active: None,
                extension_active: None,
            }]
        }

        // ------------------------------------------------------------------ assistant turn
        "assistant" => {
            let msg_obj = match value.get("message") {
                Some(m) => m,
                None => return vec![],
            };
            let model = parse_model(msg_obj.get("model").and_then(|v| v.as_str()));
            let tokens_used = extract_tokens(msg_obj);
            let content_arr = match msg_obj.get("content").and_then(|c| c.as_array()) {
                Some(a) => a,
                None => return vec![],
            };

            let boost = detect_boost(&value);

            // Walk content blocks; prefer the first tool_use, then fall back to text.
            let mut first_text: Option<String> = None;
            let mut tool_name: Option<String> = None;
            let mut bash_command: Option<String> = None;
            let mut files_changed: Vec<FileChange> = vec![];
            let mut subagent_model: Option<AgentModel> = None;
            let mut skill_active: Option<String> = None;

            for block in content_arr {
                let block_type = block.get("type").and_then(|v| v.as_str()).unwrap_or("");
                match block_type {
                    "text" => {
                        if first_text.is_none() {
                            first_text = block.get("text").and_then(|v| v.as_str()).map(|s| s.to_string());
                        }
                    }
                    "thinking" => {}
                    "tool_use" => {
                        if tool_name.is_none() {
                            let name = block
                                .get("name")
                                .and_then(|v| v.as_str())
                                .unwrap_or("")
                                .to_string();

                            let input = block.get("input").cloned().unwrap_or(Value::Null);

                            if name == "Bash" || name == "bash" || name == "computer" {
                                bash_command = input
                                    .get("command")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string());
                            }

                            if name == "str_replace_editor"
                                || name == "write_file"
                                || name == "Edit"
                                || name == "Write"
                                || name == "MultiEdit"
                            {
                                if let Some(path) = input
                                    .get("path")
                                    .or_else(|| input.get("file_path"))
                                    .and_then(|v| v.as_str())
                                {
                                    let language = language_from_path(path);
                                    files_changed.push(FileChange {
                                        path: path.to_string(),
                                        lines_added: 0,
                                        language,
                                    });
                                }
                            }

                            if let Some(ref cmd) = bash_command {
                                subagent_model = detect_subagent_model(cmd);
                            }

                            if name.starts_with("mcp__") {
                                let parts: Vec<&str> = name.splitn(3, "__").collect();
                                if parts.len() >= 3 {
                                    skill_active = Some(parts[1].to_string());
                                }
                            }

                            if name == "Task" || name == "dispatch_agent" || name == "Agent" {
                                if subagent_model.is_none() {
                                    let task_model_str = input
                                        .get("model")
                                        .and_then(|v| v.as_str());
                                    subagent_model = task_model_str.map(|s| parse_model(Some(s)));
                                }
                            }

                            tool_name = Some(name);
                        }
                    }
                    _ => {}
                }
            }

            let status = determine_status(&tool_name, &bash_command, &subagent_model);
            let station = detect_station(tool_name.as_deref(), bash_command.as_deref());
            let integration = bash_command.as_deref().and_then(detect_integration);
            let mcp_server = tool_name.as_deref().and_then(detect_mcp_server);
            let message = first_text.as_deref().map(|t| truncate_bubble(t, 60));

            let main_event = AgentEvent {
                timestamp,
                agent_id: agent_id.to_string(),
                model: model.clone(),
                status,
                station,
                boost,
                message,
                tool_call: tool_name,
                files_changed,
                bash_command: bash_command.clone(),
                integration,
                mcp_server,
                tokens_used,
                skill_active,
                extension_active: None,
            };

            let mut events = vec![main_event];

            // If a subagent CLI was detected via bash, emit a synthetic event
            // for the external agent so it gets its own sprite on the dashboard.
            if let Some(ref sub_model) = subagent_model {
                let sub_agent_id = match sub_model {
                    AgentModel::Gpt54 | AgentModel::Gpt54Fast => "codex-cli",
                    AgentModel::Gpt53Codex => "codex-cli",
                    AgentModel::Gpt52Codex => "codex-cli",
                    AgentModel::Gpt51CodexMax | AgentModel::Gpt51CodexMini => "codex-cli",
                    AgentModel::Gpt5Mini => "codex-cli",
                    AgentModel::Gemini31Pro | AgentModel::Gemini31FlashLite => "gemini-cli",
                    AgentModel::Gemini30Pro | AgentModel::Gemini30Flash => "gemini-cli",
                    AgentModel::Gemini25Flash => "gemini-cli",
                    _ => "external-cli",
                };
                let sub_bubble = bash_command
                    .as_deref()
                    .map(|cmd| truncate_bubble(cmd, 60));

                events.push(AgentEvent {
                    timestamp,
                    agent_id: sub_agent_id.to_string(),
                    model: sub_model.clone(),
                    status: AgentStatus::Bash,
                    station: StationId::Terminal,
                    boost: None,
                    message: sub_bubble,
                    tool_call: Some("Bash".to_string()),
                    files_changed: vec![],
                    bash_command,
                    integration: None,
                    mcp_server: None,
                    tokens_used: 0,
                    skill_active: None,
                    extension_active: None,
                });
            }

            events
        }

        // ------------------------------------------------------------------ tool_result
        "tool_result" => {
            let content_text = extract_tool_result_text(&value);
            let message = content_text
                .as_deref()
                .map(|t| truncate_bubble(t, 60));

            vec![AgentEvent {
                timestamp,
                agent_id: agent_id.to_string(),
                model: AgentModel::Sonnet46,
                status: AgentStatus::Reviewing,
                station: StationId::Command,
                boost: None,
                message,
                tool_call: None,
                files_changed: vec![],
                bash_command: None,
                integration: None,
                mcp_server: None,
                tokens_used: 0,
                skill_active: None,
                extension_active: None,
            }]
        }

        // ------------------------------------------------------------------ system / unknown
        _ => vec![],
    }
}

// ---------------------------------------------------------------------------
// Helper: determine agent status
// ---------------------------------------------------------------------------
fn determine_status(
    tool_name: &Option<String>,
    bash_command: &Option<String>,
    subagent: &Option<AgentModel>,
) -> AgentStatus {
    if subagent.is_some() {
        return AgentStatus::Delegating;
    }
    match tool_name.as_deref() {
        Some("Bash") | Some("bash") | Some("computer") => AgentStatus::Bash,
        Some("Task") | Some("dispatch_agent") => AgentStatus::Delegating,
        Some("str_replace_editor")
        | Some("write_file")
        | Some("Edit")
        | Some("Write")
        | Some("MultiEdit") => AgentStatus::Coding,
        Some(_) => {
            // bash command heuristics
            if let Some(cmd) = bash_command {
                if cmd.contains("test") || cmd.contains("jest") || cmd.contains("cargo test") {
                    return AgentStatus::Bash;
                }
            }
            AgentStatus::Thinking
        }
        None => AgentStatus::Thinking,
    }
}

// ---------------------------------------------------------------------------
// Public helpers (also called from other modules / tests)
// ---------------------------------------------------------------------------

/// Detect which station an event belongs to based on content heuristics.
pub fn detect_station(tool_name: Option<&str>, bash_command: Option<&str>) -> StationId {
    match (tool_name, bash_command) {
        // File edits → CodeBench
        (
            Some("str_replace_editor")
            | Some("write_file")
            | Some("Edit")
            | Some("Write")
            | Some("MultiEdit"),
            _,
        ) => StationId::CodeBench,
        // Test commands → TestLab
        (_, Some(cmd))
            if cmd.contains("test")
                || cmd.contains("jest")
                || cmd.contains("pytest")
                || cmd.contains("cargo test")
                || cmd.contains("vitest")
                || cmd.contains("mocha") =>
        {
            StationId::TestLab
        }
        // Git push / CI → DeployDock
        (_, Some(cmd))
            if cmd.contains("git push")
                || cmd.contains("gh pr")
                || cmd.contains("kubectl")
                || cmd.contains("docker push")
                || cmd.contains("npm publish") =>
        {
            StationId::DeployDock
        }
        // Web / research tools → ResearchStation
        (Some("web_search") | Some("read_url") | Some("WebSearch") | Some("WebFetch"), _) => {
            StationId::ResearchStation
        }
        // MCP tools → ResearchStation (external integrations)
        (Some(name), _) if name.starts_with("mcp__") => StationId::ResearchStation,
        // Delegation → Command
        (Some("Task") | Some("dispatch_agent"), _) => StationId::Command,
        // Default bash → Terminal
        (Some("Bash") | Some("bash") | Some("computer"), _) => StationId::Terminal,
        _ => StationId::Command,
    }
}

/// Detect boost mode from a parsed entry (thinking blocks, model flags, etc.)
pub fn detect_boost(value: &Value) -> Option<BoostMode> {
    let msg_obj = value.get("message")?;

    // Check model string for effort / boost flags
    if let Some(model_str) = msg_obj.get("model").and_then(|v| v.as_str()) {
        if model_str.contains("opus") {
            return Some(BoostMode::OpusPlan);
        }
    }

    // Walk content blocks looking for thinking type
    if let Some(content) = msg_obj.get("content").and_then(|v| v.as_array()) {
        for block in content {
            let block_type = block.get("type").and_then(|v| v.as_str()).unwrap_or("");
            if block_type == "thinking" {
                // Extended thinking active
                return Some(BoostMode::ExtendedThinking);
            }
        }
    }

    // Check usage for budget-constrained thinking (budget_tokens field)
    if let Some(usage) = msg_obj.get("usage") {
        if let Some(budget) = usage.get("budget_tokens").and_then(|v| v.as_u64()) {
            return Some(match budget {
                0..=2_000 => BoostMode::EffortLow,
                2_001..=8_000 => BoostMode::EffortMedium,
                _ => BoostMode::EffortHigh,
            });
        }
    }

    None
}

/// Detect which external integration is being used from a bash command.
pub fn detect_integration(bash_cmd: &str) -> Option<String> {
    // GitHub / Git hosting
    if bash_cmd.contains("git push")
        || bash_cmd.contains("gh ")
        || bash_cmd.contains("github")
    {
        return Some("github".to_string());
    }
    // GitLab
    if bash_cmd.contains("glab ") || bash_cmd.contains("gitlab") {
        return Some("gitlab".to_string());
    }
    // Jira
    if bash_cmd.contains("jira") {
        return Some("jira".to_string());
    }
    // Confluence
    if bash_cmd.contains("confluence") {
        return Some("confluence".to_string());
    }
    // Slack
    if bash_cmd.contains("slack") {
        return Some("slack".to_string());
    }
    // Linear
    if bash_cmd.contains("linear") {
        return Some("linear".to_string());
    }
    // Vercel / Netlify deploys
    if bash_cmd.contains("vercel ") || bash_cmd.contains("netlify ") {
        return Some("vercel".to_string());
    }
    // AWS / cloud CLIs
    if bash_cmd.contains("aws ") {
        return Some("aws".to_string());
    }
    if bash_cmd.contains("gcloud ") || bash_cmd.contains("gsutil ") {
        return Some("gcp".to_string());
    }
    if bash_cmd.contains("az ") && bash_cmd.contains("azure") {
        return Some("azure".to_string());
    }
    None
}

/// Detect if a tool call name maps to an MCP server.
pub fn detect_mcp_server(tool_name: &str) -> Option<String> {
    // Structured MCP tool names: mcp__<server>__<tool>
    if tool_name.starts_with("mcp__") {
        let parts: Vec<&str> = tool_name.splitn(3, "__").collect();
        if parts.len() >= 2 {
            return Some(parts[1].to_string());
        }
    }
    // Legacy / flat-named MCP tools
    if tool_name.starts_with("filesystem") || tool_name == "read_file" || tool_name == "write_file" {
        return Some("filesystem".to_string());
    }
    if tool_name.starts_with("browser") || tool_name == "read_url" {
        return Some("browser".to_string());
    }
    if tool_name.starts_with("database") || tool_name == "query_db" {
        return Some("database".to_string());
    }
    if tool_name == "web_search" || tool_name == "WebSearch" {
        return Some("web_search".to_string());
    }
    None
}

/// Detect which sub-agent CLI is being invoked from a bash command.
pub fn detect_subagent_model(bash_cmd: &str) -> Option<AgentModel> {
    if bash_cmd.contains("codex") {
        return Some(AgentModel::Gpt54);
    }
    if bash_cmd.contains("gemini") {
        return Some(AgentModel::Gemini31Pro);
    }
    // Aider uses GPT/Claude under the hood; detect as codex if explicitly gpt-4
    if bash_cmd.contains("aider") && bash_cmd.contains("gpt-4") {
        return Some(AgentModel::Gpt54);
    }
    None
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/// Map a Claude model string to AgentModel.
fn parse_model(model_str: Option<&str>) -> AgentModel {
    match model_str.unwrap_or("") {
        s if s.contains("claude-opus-4") || s.contains("claude-opus-4-6") => AgentModel::Opus46,
        s if s.contains("claude-sonnet-4-6") || s.contains("claude-sonnet-4.6") => AgentModel::Sonnet46,
        s if s.contains("claude-haiku-4-5") || s.contains("claude-haiku-4.5") => AgentModel::Haiku45,
        s if s.contains("claude-sonnet-4-5") || s.contains("claude-sonnet-4.5") => AgentModel::Sonnet45,
        s if s.contains("claude-opus-4-5") || s.contains("claude-opus-4.5") => AgentModel::Opus45,
        s if s.contains("claude-sonnet-4") => AgentModel::Sonnet46, // generic sonnet-4 → latest
        s if s.contains("claude-opus") => AgentModel::Opus46,
        s if s.contains("claude-haiku") => AgentModel::Haiku45,
        s if s.contains("claude-sonnet") => AgentModel::Sonnet46,
        s if s.contains("gpt-4") || s.contains("o4") || s.contains("o3") => AgentModel::Gpt54,
        s if s.contains("gemini") => AgentModel::Gemini31Pro,
        _ => AgentModel::Sonnet46, // safe default
    }
}

/// Extract total tokens used from a message object's usage block.
fn extract_tokens(msg_obj: &Value) -> u64 {
    let usage = match msg_obj.get("usage") {
        Some(u) => u,
        None => return 0,
    };
    let input = usage.get("input_tokens").and_then(|v| v.as_u64()).unwrap_or(0);
    let output = usage.get("output_tokens").and_then(|v| v.as_u64()).unwrap_or(0);
    input + output
}

/// Extract plain text from a human message's content.
fn extract_human_text(value: &Value) -> Option<String> {
    let content = value.get("message")?.get("content")?;
    // content may be a string or an array of blocks
    if let Some(s) = content.as_str() {
        return Some(s.to_string());
    }
    if let Some(arr) = content.as_array() {
        for block in arr {
            if block.get("type").and_then(|v| v.as_str()) == Some("text") {
                if let Some(t) = block.get("text").and_then(|v| v.as_str()) {
                    return Some(t.to_string());
                }
            }
        }
    }
    None
}

/// Extract plain text from a tool_result entry's content.
fn extract_tool_result_text(value: &Value) -> Option<String> {
    let content = value.get("content")?;
    if let Some(s) = content.as_str() {
        return Some(s.to_string());
    }
    if let Some(arr) = content.as_array() {
        for block in arr {
            if block.get("type").and_then(|v| v.as_str()) == Some("text") {
                if let Some(t) = block.get("text").and_then(|v| v.as_str()) {
                    return Some(t.to_string());
                }
            }
        }
    }
    None
}

/// Truncate a string to at most `max_chars` characters for speech bubble display.
fn truncate_bubble(text: &str, max_chars: usize) -> String {
    let trimmed = text.trim();
    // Strip leading markdown headers / whitespace
    let cleaned = trimmed.trim_start_matches('#').trim();
    let mut chars = cleaned.chars();
    let mut result = String::with_capacity(max_chars + 3);
    let mut count = 0;
    for ch in chars.by_ref() {
        if count >= max_chars {
            result.push_str("...");
            break;
        }
        // Replace newlines with spaces for single-line display
        result.push(if ch == '\n' || ch == '\r' { ' ' } else { ch });
        count += 1;
    }
    result
}

/// Infer programming language from a file path extension.
fn language_from_path(path: &str) -> String {
    let ext = path.rsplit('.').next().unwrap_or("").to_lowercase();
    match ext.as_str() {
        "rs" => "Rust",
        "ts" | "tsx" => "TypeScript",
        "js" | "jsx" | "mjs" | "cjs" => "JavaScript",
        "py" => "Python",
        "go" => "Go",
        "java" => "Java",
        "kt" | "kts" => "Kotlin",
        "swift" => "Swift",
        "cs" => "C#",
        "cpp" | "cc" | "cxx" => "C++",
        "c" | "h" => "C",
        "rb" => "Ruby",
        "php" => "PHP",
        "sh" | "bash" | "zsh" => "Shell",
        "md" | "mdx" => "Markdown",
        "json" => "JSON",
        "yaml" | "yml" => "YAML",
        "toml" => "TOML",
        "html" | "htm" => "HTML",
        "css" | "scss" | "sass" => "CSS",
        "sql" => "SQL",
        _ => "Text",
    }
    .to_string()
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_truncate_bubble() {
        assert_eq!(truncate_bubble("hello world", 60), "hello world");
        let long = "a".repeat(80);
        let result = truncate_bubble(&long, 60);
        assert!(result.ends_with("..."));
        assert!(result.len() <= 63);
    }

    #[test]
    fn test_parse_malformed_returns_empty() {
        assert!(parse_claude_line("not json", "agent1").is_empty());
        assert!(parse_claude_line("", "agent1").is_empty());
        assert!(parse_claude_line("{}", "agent1").is_empty());
    }

    #[test]
    fn test_detect_integration_github() {
        assert_eq!(
            detect_integration("git push origin main"),
            Some("github".to_string())
        );
        assert_eq!(detect_integration("gh pr create"), Some("github".to_string()));
    }

    #[test]
    fn test_detect_mcp_server_structured() {
        assert_eq!(
            detect_mcp_server("mcp__filesystem__read_file"),
            Some("filesystem".to_string())
        );
        assert_eq!(
            detect_mcp_server("mcp__browser__navigate"),
            Some("browser".to_string())
        );
    }

    #[test]
    fn test_detect_station_codebench() {
        assert_eq!(
            detect_station(Some("str_replace_editor"), None),
            StationId::CodeBench
        );
        assert_eq!(detect_station(Some("Edit"), None), StationId::CodeBench);
    }

    #[test]
    fn test_detect_station_testlab() {
        assert_eq!(
            detect_station(Some("Bash"), Some("cargo test --all")),
            StationId::TestLab
        );
    }

    #[test]
    fn test_detect_station_deploydock() {
        assert_eq!(
            detect_station(Some("Bash"), Some("git push origin main")),
            StationId::DeployDock
        );
    }

    #[test]
    fn test_parse_assistant_tool_use() {
        let line = r#"{"type":"assistant","timestamp":"2025-01-01T00:00:00Z","message":{"id":"msg_01","model":"claude-sonnet-4-6-20251001","content":[{"type":"tool_use","id":"tu_01","name":"Bash","input":{"command":"cargo build"}}],"usage":{"input_tokens":100,"output_tokens":20}}}"#;
        let events = parse_claude_line(line, "agent1");
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].tool_call, Some("Bash".to_string()));
        assert_eq!(events[0].bash_command, Some("cargo build".to_string()));
        assert_eq!(events[0].station, StationId::Terminal);
        assert_eq!(events[0].tokens_used, 120);
    }

    #[test]
    fn test_parse_assistant_thinking() {
        let line = r#"{"type":"assistant","timestamp":"2025-01-01T00:00:00Z","message":{"id":"msg_02","model":"claude-sonnet-4-6","content":[{"type":"thinking","thinking":"Let me reason..."},{"type":"text","text":"I will now help you."}],"usage":{"input_tokens":50,"output_tokens":10}}}"#;
        let events = parse_claude_line(line, "agent1");
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].boost, Some(BoostMode::ExtendedThinking));
        assert!(events[0].message.is_some());
    }

    #[test]
    fn test_parse_tool_result() {
        let line = r#"{"type":"tool_result","timestamp":"2025-01-01T00:00:00Z","tool_use_id":"tu_01","content":[{"type":"text","text":"Build succeeded"}]}"#;
        let events = parse_claude_line(line, "agent1");
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].status, AgentStatus::Reviewing);
    }

    #[test]
    fn test_parse_codex_subagent() {
        let line = r#"{"type":"assistant","timestamp":"2025-01-01T00:00:00Z","message":{"id":"msg_03","model":"claude-opus-4-6","content":[{"type":"tool_use","id":"tu_02","name":"Bash","input":{"command":"codex exec \"hello\""}}],"usage":{"input_tokens":50,"output_tokens":10}}}"#;
        let events = parse_claude_line(line, "main");
        assert_eq!(events.len(), 2, "Should emit main + codex-cli events");
        assert_eq!(events[0].agent_id, "main");
        assert_eq!(events[0].status, AgentStatus::Delegating);
        assert_eq!(events[1].agent_id, "codex-cli");
        assert_eq!(events[1].status, AgentStatus::Bash);
        assert_eq!(events[1].model, AgentModel::Gpt54);
    }

    #[test]
    fn test_language_from_path() {
        assert_eq!(language_from_path("src/main.rs"), "Rust");
        assert_eq!(language_from_path("app.tsx"), "TypeScript");
        assert_eq!(language_from_path("script.sh"), "Shell");
    }
}

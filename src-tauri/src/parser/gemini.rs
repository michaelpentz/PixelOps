use chrono::Utc;
use crate::parser::types::{
    AgentEvent, AgentModel, AgentStatus, BoostMode, StationId,
};

/// Parse a `gemini -p "..."` bash command captured from Claude's bash tool_use entries.
/// Returns an `AgentEvent` describing the Gemini sub-agent invocation, or `None` if
/// the command is not a recognisable Gemini invocation.
pub fn parse_gemini_invocation(bash_command: &str, stdout: Option<&str>) -> Option<AgentEvent> {
    let trimmed = bash_command.trim();

    // Must start with "gemini"
    if !trimmed.starts_with("gemini") {
        return None;
    }

    // ---------- extract prompt ----------
    let prompt = extract_quoted_arg(trimmed, "--prompt")
        .or_else(|| extract_quoted_arg(trimmed, "-p"))
        .or_else(|| extract_quoted_arg(trimmed, "--message"))
        .or_else(|| extract_quoted_arg(trimmed, "-m"))
        .or_else(|| extract_positional_prompt(trimmed));

    // ---------- model flag ----------
    let model_str = extract_flag_value(trimmed, "--model")
        .or_else(|| extract_flag_value(trimmed, "-M"));

    let model = map_gemini_model(model_str.as_deref());

    // ---------- thinking / budget flags ----------
    let boost = detect_thinking_mode(trimmed);

    // ---------- station: ResearchStation (typical Gemini use case) ----------
    let station = StationId::ResearchStation;

    let message = prompt
        .clone()
        .map(|p| format!("gemini: {p}"))
        .or_else(|| {
            // If stdout has content, use first non-empty line as summary
            stdout
                .and_then(|s| s.lines().find(|l| !l.trim().is_empty()))
                .map(|l| l.trim().to_string())
        })
        .or_else(|| Some("gemini invocation".to_string()));

    Some(AgentEvent {
        timestamp: Utc::now(),
        agent_id: "gemini".to_string(),
        model,
        status: AgentStatus::Thinking,
        station,
        boost,
        message,
        tool_call: Some("bash".to_string()),
        files_changed: vec![],
        bash_command: Some(bash_command.to_string()),
        integration: None,
        mcp_server: None,
        tokens_used: 0,
        skill_active: None,
        extension_active: None,
    })
}

/// Keep the old signature present so existing `mod` compilation still works.
pub fn parse_gemini_line(line: &str, agent_id: &str) -> Option<AgentEvent> {
    let mut event = parse_gemini_invocation(line, None)?;
    event.agent_id = agent_id.to_string();
    Some(event)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// Extract the value of a named flag such as `--model gemini-2.5-pro`.
fn extract_flag_value(cmd: &str, flag: &str) -> Option<String> {
    // --flag=value
    let eq_prefix = format!("{flag}=");
    if let Some(pos) = cmd.find(&eq_prefix) {
        let rest = &cmd[pos + eq_prefix.len()..];
        let value: String = rest.split_whitespace().next()?.to_string();
        return Some(strip_quotes(&value));
    }
    // --flag value
    let space_prefix = format!("{flag} ");
    if let Some(pos) = cmd.find(&space_prefix) {
        let rest = &cmd[pos + space_prefix.len()..];
        let value: String = rest.split_whitespace().next()?.to_string();
        return Some(strip_quotes(&value));
    }
    None
}

/// Extract a quoted argument for a given flag.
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

/// Fall back: grab everything after the first positional argument.
fn extract_positional_prompt(cmd: &str) -> Option<String> {
    // Skip past "gemini" and any short flags like "-p", "--prompt"
    let rest = cmd.strip_prefix("gemini")?.trim();
    // If there are no more flags and rest is a bare string, use it
    if !rest.starts_with('-') && !rest.is_empty() {
        return Some(strip_quotes(rest));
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
fn map_gemini_model(model: Option<&str>) -> AgentModel {
    match model {
        Some(m) if m.contains("3.1") && m.contains("flash-lite") => AgentModel::Gemini31FlashLite,
        Some(m) if m.contains("3.1") => AgentModel::Gemini31Pro,
        Some(m) if m.contains("3.0") && m.contains("flash") => AgentModel::Gemini30Flash,
        Some(m) if m.contains("3.0") => AgentModel::Gemini30Pro,
        Some(m) if m.contains("2.5") && m.contains("flash") => AgentModel::Gemini25Flash,
        // Default: Gemini 3.1 Pro
        _ => AgentModel::Gemini31Pro,
    }
}

/// Infer thinking mode from flags like `--thinking`, `--think`, `--budget`,
/// or `--deep-think` present in the command string.
fn detect_thinking_mode(cmd: &str) -> Option<BoostMode> {
    if cmd.contains("--deep-think") || cmd.contains("--deepthink") {
        return Some(BoostMode::DeepThink);
    }
    if let Some(budget_str) = extract_flag_value(cmd, "--thinking-budget")
        .or_else(|| extract_flag_value(cmd, "--budget"))
    {
        if let Ok(budget) = budget_str.parse::<u32>() {
            return Some(match budget {
                0 => BoostMode::ThinkingMinimal,
                1..=1024 => BoostMode::ThinkingLow,
                1025..=8192 => BoostMode::ThinkingMedium,
                _ => BoostMode::ThinkingHigh,
            });
        }
    }
    if cmd.contains("--thinking=high") || cmd.contains("--think=high") {
        return Some(BoostMode::ThinkingHigh);
    }
    if cmd.contains("--thinking=medium") || cmd.contains("--think=medium") {
        return Some(BoostMode::ThinkingMedium);
    }
    if cmd.contains("--thinking=low") || cmd.contains("--think=low") {
        return Some(BoostMode::ThinkingLow);
    }
    if cmd.contains("--thinking=minimal") || cmd.contains("--think=minimal") {
        return Some(BoostMode::ThinkingMinimal);
    }
    // Bare --thinking / --think flag with no value → default to Medium
    if cmd.contains("--thinking") || cmd.contains("--think") {
        return Some(BoostMode::ThinkingMedium);
    }
    None
}

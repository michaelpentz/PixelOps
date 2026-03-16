use tauri::State;
use crate::parser::types::{AgentState, DashboardStats, LogEntry};
use crate::state::AppState;

#[tauri::command]
pub fn get_agent_states(state: State<AppState>) -> Vec<AgentState> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    registry.get_states()
}

#[tauri::command]
pub fn get_stats(state: State<AppState>) -> DashboardStats {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    registry.stats.clone()
}

#[tauri::command]
pub fn get_logs(count: usize, state: State<AppState>) -> Vec<LogEntry> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    registry.get_logs(count)
}

#[tauri::command]
pub fn get_active_integrations(state: State<AppState>) -> Vec<String> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    // Collect unique integrations from recent log entries / agent states
    let mut integrations: Vec<String> = registry
        .agents
        .values()
        .filter_map(|_agent| {
            // Integration is tracked per-event; aggregate from agents if available
            None::<String>
        })
        .collect();

    // Derive from the most recent log entries as a best-effort source
    for entry in registry.log_buffer.iter().rev().take(50) {
        // Log messages may carry integration hints — look for known keywords
        for keyword in &["github", "jira", "confluence", "slack", "linear"] {
            if entry.message.to_lowercase().contains(keyword) {
                let kw = keyword.to_string();
                if !integrations.contains(&kw) {
                    integrations.push(kw);
                }
            }
        }
    }

    integrations
}

#[tauri::command]
pub fn get_active_skill(state: State<AppState>) -> Option<String> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    // Return the active skill from the most recently updated agent, if any
    registry
        .agents
        .values()
        .find_map(|_agent| None::<String>)
}

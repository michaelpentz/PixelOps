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
    registry.get_active_integrations()
}

#[tauri::command]
pub fn get_active_mcp_servers(state: State<AppState>) -> Vec<String> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    registry.get_active_mcp_servers()
}

#[tauri::command]
pub fn get_active_skills(state: State<AppState>) -> Vec<String> {
    let registry = state.0.lock().unwrap_or_else(|e| e.into_inner());
    registry.get_active_skills()
}

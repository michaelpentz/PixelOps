pub mod commands;
pub mod parser;
pub mod state;
pub mod terminal;
pub mod watcher;

use commands::dashboard::{get_active_integrations, get_active_mcp_servers, get_active_skills, get_agent_states, get_logs, get_stats};
use commands::terminal::{kill_shell, resize_pty, spawn_shell, write_stdin};
use state::{AgentRegistry, AppState};
use terminal::PtyManager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState(std::sync::Mutex::new(AgentRegistry::new())))
        .manage(PtyManager::new())
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = watcher::start_watcher(handle).await {
                    eprintln!("Watcher error: {e}");
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Dashboard commands
            get_agent_states,
            get_stats,
            get_logs,
            get_active_integrations,
            get_active_mcp_servers,
            get_active_skills,
            // Terminal commands
            spawn_shell,
            write_stdin,
            resize_pty,
            kill_shell,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

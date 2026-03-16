pub mod agents;

pub use agents::AgentRegistry;

/// Tauri managed state wrapper — holds the registry behind a Mutex
/// so it can be safely shared across async command handlers.
pub struct AppState(pub std::sync::Mutex<AgentRegistry>);

pub mod pty_bridge;

use std::collections::HashMap;
use std::sync::Mutex;

pub use pty_bridge::PtySession;

/// Global registry of active PTY sessions keyed by session ID.
pub struct PtyManager {
    pub sessions: Mutex<HashMap<String, PtySession>>,
}

impl PtyManager {
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(HashMap::new()),
        }
    }
}

impl Default for PtyManager {
    fn default() -> Self {
        Self::new()
    }
}

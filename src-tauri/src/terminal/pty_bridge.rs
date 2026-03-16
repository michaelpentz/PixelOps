/// ConPTY ↔ Tauri IPC bridge using portable-pty.
/// Spawns a real Windows shell process and bridges stdio to xterm.js via Tauri events.
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use std::io::Write;
use std::sync::{Arc, Mutex};

/// Newtype wrapper that asserts `Send` for the PTY master.
///
/// The `MasterPty` trait does not require `Send`, but the Windows ConPTY
/// implementation is safe to use across threads. We wrap it here so that
/// `PtySession` can be stored in a `Mutex<HashMap<…>>` managed by Tauri.
struct SendMaster(Box<dyn MasterPty>);

// SAFETY: ConPTY (and the Unix implementations) use internally-synchronized
// handles. Sending the master to another thread is sound in practice.
unsafe impl Send for SendMaster {}

/// A live PTY session wrapping a portable-pty master + child process.
pub struct PtySession {
    pub id: String,
    /// Writer to the PTY master (shell stdin). `Write + Send`.
    writer: Option<Arc<Mutex<Box<dyn Write + Send>>>>,
    /// The PTY master handle (for resize), wrapped to be `Send`.
    master: Option<Arc<Mutex<SendMaster>>>,
    /// The spawned child process (for kill).
    child: Option<Arc<Mutex<Box<dyn portable_pty::Child + Send + Sync>>>>,
}

impl PtySession {
    /// Create a stub session with no underlying PTY (fallback when spawn fails).
    pub fn placeholder(id: String) -> Self {
        Self {
            id,
            writer: None,
            master: None,
            child: None,
        }
    }

    /// Spawn a new PTY session with the given shell (defaults to PowerShell 7 on Windows).
    pub fn spawn(shell: Option<String>) -> Result<Self, String> {
        let pty_system = native_pty_system();

        let size = PtySize {
            rows: 30,
            cols: 120,
            pixel_width: 0,
            pixel_height: 0,
        };

        let pair = pty_system
            .openpty(size)
            .map_err(|e| format!("Failed to open PTY pair: {e}"))?;

        // Build the shell command.
        let cmd = build_command(shell);

        // Spawn the child on the slave side.
        let child = pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| format!("Failed to spawn shell: {e}"))?;

        // Get a writer to the master for stdin.
        let writer = pair
            .master
            .take_writer()
            .map_err(|e| format!("Failed to clone PTY writer: {e}"))?;

        let master = Arc::new(Mutex::new(SendMaster(pair.master)));

        Ok(Self {
            id: String::new(), // caller sets this
            writer: Some(Arc::new(Mutex::new(writer))),
            master: Some(master),
            child: Some(Arc::new(Mutex::new(child))),
        })
    }

    /// Write raw bytes to the PTY master (shell stdin).
    pub fn write_stdin(&self, data: &[u8]) -> Result<(), String> {
        let writer_arc = self
            .writer
            .as_ref()
            .ok_or_else(|| "PTY writer not available (placeholder session)".to_string())?;
        let mut writer = writer_arc.lock().unwrap_or_else(|e| e.into_inner());
        writer
            .write_all(data)
            .map_err(|e| format!("Failed to write to PTY: {e}"))
    }

    /// Resize the PTY.
    pub fn resize(&self, cols: u16, rows: u16) -> Result<(), String> {
        let master_arc = self
            .master
            .as_ref()
            .ok_or_else(|| "PTY master not available (placeholder session)".to_string())?;
        let master = master_arc.lock().unwrap_or_else(|e| e.into_inner());
        master
            .0
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| format!("Failed to resize PTY: {e}"))
    }

    /// Kill the child process.
    pub fn kill(&self) -> Result<(), String> {
        let child_arc = self
            .child
            .as_ref()
            .ok_or_else(|| "Child process not available (placeholder session)".to_string())?;
        let mut child = child_arc.lock().unwrap_or_else(|e| e.into_inner());
        child
            .kill()
            .map_err(|e| format!("Failed to kill child process: {e}"))
    }

    /// Return a reader for the PTY master stdout.
    /// Used by the Tauri event emitter to stream output to xterm.js.
    pub fn take_reader(&self) -> Result<Box<dyn std::io::Read + Send>, String> {
        let master_arc = self
            .master
            .as_ref()
            .ok_or_else(|| "PTY master not available (placeholder session)".to_string())?;
        let master = master_arc.lock().unwrap_or_else(|e| e.into_inner());
        master
            .0
            .try_clone_reader()
            .map_err(|e| format!("Failed to clone PTY reader: {e}"))
    }
}

/// Build a `CommandBuilder` for the appropriate shell.
///
/// - Windows: try `pwsh.exe`, then `powershell.exe`, then `cmd.exe`
/// - Other:   use the supplied `shell` string or fall back to `/bin/bash`
fn build_command(_shell: Option<String>) -> CommandBuilder {
    #[cfg(target_os = "windows")]
    {
        // Prefer PowerShell 7, then Windows PowerShell, then cmd.
        for candidate in &["pwsh.exe", "powershell.exe", "cmd.exe"] {
            if which_exists(candidate) {
                return CommandBuilder::new(candidate);
            }
        }
        // Last-resort fallback (should always find cmd.exe).
        CommandBuilder::new("cmd.exe")
    }

    #[cfg(not(target_os = "windows"))]
    {
        let sh = _shell
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "/bin/bash".to_string());
        CommandBuilder::new(sh)
    }
}

/// Return `true` if the program can be found on `PATH` (Windows helper).
#[cfg(target_os = "windows")]
fn which_exists(program: &str) -> bool {
    std::process::Command::new("where")
        .arg("/q")
        .arg(program)
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

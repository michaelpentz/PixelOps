use std::io::Read;
use tauri::{AppHandle, Emitter, State};
use uuid::Uuid;
use crate::terminal::{PtyManager, PtySession};

#[tauri::command]
pub fn spawn_shell(
    shell: Option<String>,
    app: AppHandle,
    pty_manager: State<PtyManager>,
) -> Result<String, String> {
    let session_id = Uuid::new_v4().to_string();

    let session = match PtySession::spawn(shell) {
        Ok(mut s) => {
            s.id = session_id.clone();

            // Take a reader and stream PTY output to the frontend.
            match s.take_reader() {
                Ok(mut reader) => {
                    let app_handle = app.clone();
                    std::thread::Builder::new()
                        .name("pty-reader".into())
                        .spawn(move || {
                            let mut buf = [0u8; 4096];
                            loop {
                                match reader.read(&mut buf) {
                                    Ok(0) => break,
                                    Ok(n) => {
                                        let data = buf[..n].to_vec();
                                        if app_handle.emit("terminal-output", data).is_err() {
                                            break; // WebView gone
                                        }
                                    }
                                    Err(e) => {
                                        eprintln!("PTY read error: {e}");
                                        break;
                                    }
                                }
                            }
                        })
                        .ok();
                }
                Err(e) => eprintln!("Failed to get PTY reader: {e}"),
            }

            s
        }
        Err(e) => {
            eprintln!("PTY spawn failed: {e}");
            PtySession::placeholder(session_id.clone())
        }
    };

    let mut sessions = pty_manager
        .sessions
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    sessions.insert(session_id.clone(), session);

    Ok(session_id)
}

#[tauri::command]
pub fn write_stdin(
    session_id: String,
    data: Vec<u8>,
    pty_manager: State<PtyManager>,
) -> Result<(), String> {
    let sessions = pty_manager
        .sessions
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    let session = sessions
        .get(&session_id)
        .ok_or_else(|| format!("session not found: {session_id}"))?;
    session.write_stdin(&data)
}

#[tauri::command]
pub fn resize_pty(
    session_id: String,
    cols: u16,
    rows: u16,
    pty_manager: State<PtyManager>,
) -> Result<(), String> {
    let sessions = pty_manager
        .sessions
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    let session = sessions
        .get(&session_id)
        .ok_or_else(|| format!("session not found: {session_id}"))?;
    session.resize(cols, rows)
}

#[tauri::command]
pub fn kill_shell(
    session_id: String,
    pty_manager: State<PtyManager>,
) -> Result<(), String> {
    let mut sessions = pty_manager
        .sessions
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    let session = sessions
        .remove(&session_id)
        .ok_or_else(|| format!("session not found: {session_id}"))?;
    session.kill()
}

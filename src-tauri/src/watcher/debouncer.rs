/// Debounce logic for rapid JSONL write events.
/// Batches events within a short window to avoid overwhelming the parser.
///
/// Usage:
///   let (tx, mut rx) = DebouncedChannel::new(100);
///   tx.send(path).await?;
///   while let Some(paths) = rx.recv().await { ... }
use std::collections::HashSet;
use std::path::PathBuf;
use std::time::Duration;
use tokio::sync::mpsc;

/// A debounced channel that batches `PathBuf` events within a quiet window.
pub struct DebouncedChannel;

impl DebouncedChannel {
    /// Create a debounced (sender, receiver) pair.
    ///
    /// `window_ms` — milliseconds of quiet time before a batch is emitted.
    ///
    /// The sender accepts raw `PathBuf` events.
    /// The receiver yields `Vec<PathBuf>` batches once no new events arrive
    /// for `window_ms` milliseconds.
    pub fn new(window_ms: u64) -> (mpsc::UnboundedSender<PathBuf>, mpsc::Receiver<Vec<PathBuf>>) {
        // raw event channel (unbounded — writers must not block)
        let (raw_tx, mut raw_rx) = mpsc::unbounded_channel::<PathBuf>();
        // debounced output channel
        let (debounced_tx, debounced_rx) = mpsc::channel::<Vec<PathBuf>>(64);

        let window = Duration::from_millis(window_ms);

        tokio::spawn(async move {
            let mut pending: HashSet<PathBuf> = HashSet::new();

            loop {
                // Block until we receive at least one event.
                match raw_rx.recv().await {
                    None => break, // all senders dropped — shut down
                    Some(path) => {
                        pending.insert(path);
                    }
                }

                // Drain additional events that arrive within the quiet window.
                loop {
                    match tokio::time::timeout(window, raw_rx.recv()).await {
                        // More events arrived before the window expired — keep batching.
                        Ok(Some(path)) => {
                            pending.insert(path);
                        }
                        // Sender closed mid-window — flush whatever we have.
                        Ok(None) => {
                            if !pending.is_empty() {
                                let batch: Vec<PathBuf> = pending.drain().collect();
                                let _ = debounced_tx.send(batch).await;
                            }
                            return;
                        }
                        // Timeout — quiet window elapsed, emit the batch.
                        Err(_) => {
                            let batch: Vec<PathBuf> = pending.drain().collect();
                            let _ = debounced_tx.send(batch).await;
                            break;
                        }
                    }
                }
            }

            // Flush any remaining events before exiting.
            if !pending.is_empty() {
                let batch: Vec<PathBuf> = pending.drain().collect();
                let _ = debounced_tx.send(batch).await;
            }
        });

        (raw_tx, debounced_rx)
    }
}

/// Legacy struct kept for API compatibility — wraps `DebouncedChannel`.
pub struct EventDebouncer {
    window_ms: u64,
}

impl EventDebouncer {
    pub fn new(window_ms: u64) -> Self {
        Self { window_ms }
    }

    /// Consume this debouncer and return a (sender, receiver) channel pair.
    pub fn into_channel(self) -> (mpsc::UnboundedSender<PathBuf>, mpsc::Receiver<Vec<PathBuf>>) {
        DebouncedChannel::new(self.window_ms)
    }
}

import { useRef, useState, useEffect } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import '@xterm/xterm/css/xterm.css';

// Keep terminal + session alive across re-mounts
let persistentTerminal: Terminal | null = null;
let persistentFit: FitAddon | null = null;
let persistentSessionId: string | null = null;
void 0; // persistentUnlisten stored on the listener below
let setupDone = false;

export function TerminalPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [launched, setLaunched] = useState(setupDone);

  // Re-attach persistent terminal to DOM when component mounts
  useEffect(() => {
    if (!launched || !containerRef.current) return;

    if (!persistentTerminal) {
      persistentTerminal = new Terminal({
        theme: {
          background: '#0c0a14',
          foreground: '#d1d5db',
          cursor: '#c084fc',
          selectionBackground: '#c084fc33',
        },
        fontFamily: 'Cascadia Code, Consolas, monospace',
        fontSize: 13,
        cursorBlink: true,
      });
      persistentFit = new FitAddon();
      persistentTerminal.loadAddon(persistentFit);
    }

    // Open into the current container (re-attaches if already opened elsewhere)
    const container = containerRef.current;
    if (container.children.length === 0) {
      persistentTerminal.open(container);
    }
    requestAnimationFrame(() => persistentFit?.fit());

    // Spawn shell if not already running
    if (!setupDone) {
      setupDone = true;
      const term = persistentTerminal;

      (async () => {
        try {
          const id = await invoke<string>('spawn_shell');
          persistentSessionId = id;

          void await listen<number[]>('terminal-output', (event) => {
            term.write(new Uint8Array(event.payload));
          });

          term.onData(async (data) => {
            if (persistentSessionId) {
              const bytes = Array.from(new TextEncoder().encode(data));
              await invoke('write_stdin', { sessionId: persistentSessionId, data: bytes }).catch(() => {});
            }
          });

          void invoke('resize_pty', {
            sessionId: id,
            cols: term.cols,
            rows: term.rows,
          }).catch(() => {});
        } catch (err) {
          term.writeln(`\r\n\x1b[31mFailed to spawn shell: ${err}\x1b[0m\r\n`);
        }
      })();
    }

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      persistentFit?.fit();
      if (persistentSessionId && persistentTerminal) {
        void invoke('resize_pty', {
          sessionId: persistentSessionId,
          cols: persistentTerminal.cols,
          rows: persistentTerminal.rows,
        }).catch(() => {});
      }
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      // Do NOT kill the shell or dispose the terminal on unmount
    };
  }, [launched]);

  if (!launched) {
    return (
      <div style={{
        width: '100%', height: '100%',
        background: '#0c0a14',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 12,
      }}>
        <span style={{ color: '#6b7280', fontSize: 13 }}>Terminal not active</span>
        <button
          onClick={() => setLaunched(true)}
          style={{
            padding: '8px 20px', fontSize: 13, fontWeight: 600,
            background: '#1e3a5f', color: '#93c5fd',
            border: '1px solid #3b82f6', borderRadius: 6, cursor: 'pointer',
          }}
        >
          Launch Terminal
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{
      width: '100%', height: '100%',
      background: '#0c0a14',
    }} />
  );
}

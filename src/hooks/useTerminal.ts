import { useRef, useEffect } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import '@xterm/xterm/css/xterm.css';

export function useTerminal(containerRef: React.RefObject<HTMLDivElement | null>) {
  const sessionId = useRef<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!containerRef.current || initialized.current) return;
    initialized.current = true;

    const terminal = new Terminal({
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

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(containerRef.current);

    // Delay fit to let the container settle its layout
    requestAnimationFrame(() => fitAddon.fit());

    let unlistenOutput: (() => void) | null = null;
    let alive = true;

    const setup = async () => {
      try {
        const id = await invoke<string>('spawn_shell');
        if (!alive) {
          // Cleanup raced — kill the shell we just spawned
          void invoke('kill_shell', { sessionId: id });
          return;
        }
        sessionId.current = id;

        unlistenOutput = await listen<number[]>('terminal-output', (event) => {
          if (alive) {
            terminal.write(new Uint8Array(event.payload));
          }
        });

        terminal.onData(async (data) => {
          if (sessionId.current && alive) {
            const bytes = Array.from(new TextEncoder().encode(data));
            await invoke('write_stdin', { sessionId: sessionId.current, data: bytes }).catch(() => {});
          }
        });

        // Send initial resize
        void invoke('resize_pty', {
          sessionId: id,
          cols: terminal.cols,
          rows: terminal.rows,
        }).catch(() => {});

      } catch (err) {
        terminal.writeln(`\r\n\x1b[31mFailed to spawn shell: ${err}\x1b[0m\r\n`);
      }
    };

    void setup();

    const resizeObserver = new ResizeObserver(() => {
      fitAddon.fit();
      if (sessionId.current && alive) {
        void invoke('resize_pty', {
          sessionId: sessionId.current,
          cols: terminal.cols,
          rows: terminal.rows,
        }).catch(() => {});
      }
    });

    resizeObserver.observe(containerRef.current);

    return () => {
      alive = false;
      resizeObserver.disconnect();
      unlistenOutput?.();
      if (sessionId.current) {
        void invoke('kill_shell', { sessionId: sessionId.current }).catch(() => {});
        sessionId.current = null;
      }
      terminal.dispose();
      initialized.current = false;
    };
  }, [containerRef]);

  return { sessionId };
}

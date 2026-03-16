# PixelOps

Desktop app that visualizes Claude Code multi-agent workflows as pixel-art characters in an isometric office.

![Screenshot placeholder](docs/screenshot.png)

## What it does

PixelOps watches Claude Code session logs in real time and renders each agent — including subagents and external CLI tools like Codex and Gemini — as a pixel-art character moving between workstations in an animated office scene.

- **Live session tracking** — tails JSONL session logs from `~/.claude/projects/`, including all subagent files
- **Multi-model support** — detects and labels Claude (Opus, Sonnet, Haiku), Codex, and Gemini agents
- **Activity-based movement** — agents move between stations (code bench, terminal, research desk, test lab, deploy dock) based on the tools they're using
- **Stats dashboard** — tracks tokens used, commits made, and lines changed across all agents
- **Simulation mode** — demo mode with scripted agent sequences for showcasing without a live session

## Tech stack

- **Frontend:** React + TypeScript, canvas-based pixel-art rendering with a game loop engine
- **Backend:** Rust (Tauri 2.x), file watcher with JSONL parser, PTY bridge for embedded terminal
- **Build:** Vite, ships as a native Windows installer (NSIS/MSI)

## Building from source

```bash
cd live-op-workshop
npm install
npm run tauri dev      # development
npm run tauri build    # release build with installers
```

Requires [Node.js](https://nodejs.org/), [Rust](https://rustup.rs/), and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

## Attribution

The pixel-art rendering engine, character sprites, and office tile assets are adapted from [pixel-agents](https://github.com/pablodelucca/pixel-agents) by Pablo De Lucca (MIT License). See [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) for full license text.

PixelOps extends the original concept with a Tauri desktop backend, live Claude Code session parsing, multi-agent orchestration visualization, and support for non-Claude CLI agents.

## License

[MIT](LICENSE)

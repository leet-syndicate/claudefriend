<div align="center">

<img src="assets/Anims/misc/hello/full.gif" alt="Claude waving hello" width="160">

# ClaudeFriend

**A Dynamic-Island-style desktop companion for Claude.**
See your usage limits, watch what Claude Code is doing, and talk to your computer, all from a
small pill at the top of your screen.

[![License](https://img.shields.io/badge/license-Apache%202.0-d97757)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows-0078d4)](INSTALL.md)
[![Release](https://img.shields.io/github/v/release/leet-syndicate/claudefriend?color=d97757)](https://github.com/leet-syndicate/claudefriend/releases/latest)

[Install](INSTALL.md) · [Contribute](CONTRIBUTING.md) · [Report a bug](https://github.com/leet-syndicate/claudefriend/issues/new/choose)

</div>

---

## What it does

| Title                                                                                                             | Description                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="assets/Anims/working/thinking/full.gif" width="96" alt="Claude thinking"><br>**Shows what Claude does** | A small animation that matches what Claude Code is doing: thinking, git push, tests, builds, limits, ...                                                    |
| <img src="assets/Anims/idle/idle_coffee/full.gif" width="96" alt="Claude with coffee"><br>**Tracks your usage**   | Click the pill to expand it and see your 5-hour and 7-day Claude usage limits at a glance.                                                                  |
| <img src="assets/Anims/special/celebrate/full.gif" width="96" alt="Claude celebrating"><br>**Types what you say** | Press a hotkey or say a buzzword and speak. Local Whisper types it into any app. Nothing leaves your PC unless you turn on the optional cloud text editing. |

Plus voice commands ("open Discord", "expand"), any spoken language with optional translation
to English, GPU acceleration, and automatic updates.

## How it works

```mermaid
flowchart LR
    subgraph CC["Claude Code"]
        hooks["Hooks and status line"]
    end
    subgraph Bridge["claudefriend-bridge plugin"]
        state[("Session state file")]
    end
    subgraph App["ClaudeFriend"]
        direction TB
        island["Island: animation and usage bars"]
        rust["Rust core: settings and updates"]
        engine["C++ dictation engine"]
    end

    hooks -->|"events"| state
    state -->|"what is Claude doing?"| rust
    rust --> island
    claude_api(["Claude usage"]) -->|"5h / 7d limits"| rust

    mic(["Microphone"]) --> engine
    hotkey(["Hotkey or buzzword"]) --> engine
    engine -->|"local Whisper"| text["Typed into the focused app"]
    engine -->|"state, voice commands"| rust
```

- **Island.** A transparent, click-through window pinned to the top of the screen. It stays
  small until you click it.
- **Bridge plugin.** Runs inside Claude Code and writes what Claude is doing to a small file;
  the app picks the animation that fits.
- **Dictation.** A separate native engine listens for the hotkey or buzzword, records, runs
  Whisper on your machine and types the result. Spoken words are never logged or uploaded.

## Get started

Download the [latest release](https://github.com/leet-syndicate/claudefriend/releases/latest)
and follow the **[installation guide](INSTALL.md)**. It also covers setting up dictation,
connecting Claude Code and building from source.

**Built with** Tauri 2 (Rust), React, TypeScript, Tailwind v4 and a C++ engine on whisper.cpp.

## Contributing

<img src="assets/Anims/idle/idle_heart/full.gif" align="right" width="96" alt="Claude with a heart">

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for how to start and what we
expect, and the [Code of Conduct](CODE_OF_CONDUCT.md). Security problems go through
[SECURITY.md](SECURITY.md), never a public issue.

## Credits and license

Animations are [MyClawd](https://github.com/CodeChrisB/MyClawd) by Buchberger Christopher
(CodeChrisB), see [`assets/Anims/CREDITS.txt`](assets/Anims/CREDITS.txt). ClaudeFriend is
independent and not affiliated with the MyClawd project or with Anthropic.

Licensed under the [Apache License 2.0](LICENSE).

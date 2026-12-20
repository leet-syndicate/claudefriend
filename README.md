# ClaudeFriend

A Dynamic-Island-style desktop companion for Claude usage and Claude Code activity. Windows-first.

Stack: Tauri 2 (Rust) + React + TypeScript + Tailwind v4 + Vite, pnpm.

## Develop

Needs Node, pnpm, Rust (MSVC toolchain) and WebView2.

```
pnpm install
pnpm tauri dev      # run the app
pnpm check          # typecheck + lint + format check
cargo clippy        # in src-tauri
```

## Dictation (native C++ engine)

Dictation runs in a separate C++ process (`native/dictation`: global hotkey, microphone, local
Whisper via whisper.cpp, typing into the focused app). Rust only starts it and relays its state.
One-time setup, then toggle it on in Settings (cog in the expanded pill):

```
pnpm native:build   # needs CMake + MSVC Build Tools; fetches whisper.cpp v1.9.6; output in native/b
pnpm native:model   # downloads the ~190 MB multilingual model (ggml-small-q5_1)
```

Default hotkey: `Ctrl+Shift+D`. Click it in Settings to record another: a key combo, or just modifiers (hold two or more, e.g. Ctrl + Shift + Alt, then let go). A modifiers-only hotkey fires as soon as all of them are down; Windows may also use Ctrl+Shift or Alt+Shift to switch keyboard layouts. In Settings, choose Toggle (press to start, press again to stop and type) or Hold (listen while held).
In Toggle mode, "Stop automatically" ends the recording when you stop speaking. After a pause the local model transcribes what you said and checks whether it sounds finished; if it sounds unfinished (trailing "and", a comma, no full stop) it keeps waiting up to 5 s.
Speak any language and have it typed in English (Whisper translates only into English), or keep it as spoken.

More dictation options (Settings): voice commands ("open settings", "close settings", "expand",
"collapse"), and CPU/GPU processing.

GPU (AMD, NVIDIA or Intel) is used automatically when the graphics driver supports Vulkan; users need no SDK or rebuild.
Building the engine with GPU support needs the [Vulkan SDK](https://vulkan.lunarg.com/) (`winget install KhronosGroup.VulkanSDK`); without it the build is CPU only.

### Engine layout (`native/dictation/src`)

One static library per component (see `cmake/component.cmake`); a component only uses the ones below it.

```
core/    protocol (stdin/stdout lines), text (UTF-8/16), system (cores, CPU load, memory)
audio/   recorder (microphone capture), devices (microphone list)
speech/  transcriber (Whisper), gpu (backend loading, GPU choice), wav (dev check loader)
input/   hotkey (combo parsing), typer (types or pastes text into the focused app)
voice/   commands (whole-phrase voice commands)
app/     engine (hotkey -> record -> transcribe -> type), cli (--selftest, --transcribe, ...)
```

## Claude Code plugin (what Claude is doing, as animations)

The `claudefriend-bridge` plugin watches Claude Code and writes what it is doing (git push, `gh pr`, tests, builds, permission
prompts, limits, effort, context...) to a small state file per session. The 100 GIFs in `assets/Anims` are mapped to those events.

> The plugin and its state files work today. The island does not read them yet: that wiring is the next step.

**Needs:** Claude Code 2.1.275 or later and Node 18+ on your PATH (the hooks run `node`).

**1. Install the plugin.** In Claude Code:

```
/plugin install claudefriend-bridge --marketplace leet-syndicate/claudefriend
```

Or from a clone, for one session: `claude --plugin-dir ./plugin`.

**2. Add the status line (optional, but needed for 5h/7d limits, effort, context and model changes).** Plugins cannot set the status
line, so point it at `bridge.mjs` in `~/.claude/settings.json` (use the real path of your clone or a copy of the file):

```json
{
  "statusLine": {
    "type": "command",
    "command": "node C:/path/to/ClaudeFriend/plugin/scripts/bridge.mjs"
  }
}
```

Already have a status line? Keep it: set the environment variable `CLAUDEFRIEND_CHAIN` to your existing command. The bridge runs it and
prints its output, so you lose nothing.

**3. Check that it works.** Start Claude Code, let it run any command, then look at
`~/.claude/claudefriend/sessions/<session_id>.json` (`%USERPROFILE%\.claude\claudefriend\sessions` on Windows). `activity.anim` is the GIF it
picked, e.g. `git/git_pr.gif`. For a full trace of every event set `CLAUDEFRIEND_LOG=<file>`.

**Uninstall:** `/plugin uninstall claudefriend-bridge` and remove the `statusLine` entry.

Details, the state file format and the test suites (including real headless and interactive Claude runs) are in [`plugin/README.md`](plugin/README.md).

## Updates and releases

The app checks GitHub releases at launch and every 6 hours. When a newer signed version exists, an orange dot appears on the cog in the expanded pill, and Settings > About offers "Update and restart". Updates are verified against the public key in `src-tauri/tauri.conf.json`, so only releases signed with the matching private key are accepted.

One-time setup (private key is in `%USERPROFILE%\.tauri\claudefriend.key`, never commit it):
add its contents as the repository secret `TAURI_SIGNING_PRIVATE_KEY` (Settings > Secrets and variables > Actions).

To release: raise `version` in `package.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json` (same number), then

```
git tag vX.Y.Z && git push --tags
```

The workflow in `.github/workflows/release.yml` builds, signs and publishes the release with `latest.json`.

## Credits

Animations are [MyClawd](https://github.com/CodeChrisB/MyClawd) by Buchberger Christopher (CodeChrisB). See `assets/Anims/CREDITS.txt`. ClaudeFriend is independent and not affiliated with the MyClawd project.

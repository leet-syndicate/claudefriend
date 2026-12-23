# Installing ClaudeFriend

Two ways: **use a release** (most people), or **build from source** (to contribute). Windows
is the supported platform.

- [Install a release](#install-a-release)
- [Set up dictation](#set-up-dictation)
- [Connect Claude Code (animations)](#connect-claude-code-animations)
- [Build from source](#build-from-source)
- [Updates and releases](#updates-and-releases)

## Install a release

1. Download the installer from the [latest release](https://github.com/leet-syndicate/claudefriend/releases/latest) and run it.
2. Start ClaudeFriend. The island appears at the top centre of your screen. Click it to expand.
3. Click the cog in the expanded island to open **Settings**.

Updates arrive by themselves: an orange dot appears on the cog, and **Settings > About** offers
"Update and restart".

## Set up dictation

Dictation runs in a separate native engine and a local Whisper model. Your voice and the
transcribed text stay on your computer unless you turn on the optional cloud (below).
**Developer mode** (Settings > Developer) improves technical terms and your own vocabulary,
also locally.

**AI text editing (optional).** Natural speech understanding, AI formatting, spoken code and
prompt optimization and prompt compression need a model. Download one under **Settings > AI models** (0.5 to 5.7 GB,
plus the 31 MB [llama.cpp](https://github.com/ggml-org/llama.cpp) runtime the first time; the
models are Apache-2.0 Qwen and Gemma models). It runs on your PC, and you
can uninstall it on the same page. **Test speed** shows each model's tokens per second on your
PC. The same page offers bigger or smaller speech models (60 to 574 MB).

**Long recordings.** There is no time or length limit unless you set one (General > Time limit).
Speech is transcribed in pieces while you talk. With **Stop automatically** on, a pause after a
finished sentence still ends the recording; turn it off for long sessions, and pick your spoken
language instead of "auto".

**Cloud (optional, off by default).** Under **Settings > Cloud** you can have Claude, OpenAI,
OpenRouter, Groq or another OpenAI-compatible server edit or compress your text. Nothing is sent
until you agree; then the text and your developer vocabulary go to that address, billed by the
provider. Audio is never sent. Your API key is kept in Windows Credential Manager. You can choose
how many tokens to spend and set a monthly limit; if the cloud fails or the limit is reached, a
local model takes over, or the text is typed as spoken.

While dictation is on, the microphone stays open so ClaudeFriend can warn you the moment it is
muted (Windows shows its microphone icon). That audio is checked in memory, never saved and
never sent anywhere.

1. Open **Settings > Dictation** and switch **Enable dictation** on. The first time, the
   speech model (about 190 MB) is downloaded.
2. Press the hotkey (default `Ctrl+Shift+D`) and speak. Click the hotkey in Settings to record
   a different one: a key combo, or only modifiers (hold two or more, e.g. Ctrl + Shift + Alt,
   then let go). Windows may also use Ctrl+Shift or Alt+Shift to switch keyboard layouts.
3. Pick a mode:
   - **Toggle:** press to start, press again to stop and type.
   - **Hold:** listen while the hotkey is held.

Useful options, all under **Settings**:

| Setting                       | What it does                                                                                   |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Stop automatically + speed    | Ends the recording when you stop speaking. If it sounds unfinished it keeps waiting.           |
| Buzzword + matching           | Say a name (e.g. "Jarvis") to start listening hands-free. Matching sets how forgiving it is.   |
| Spoken language / Output      | Any language, typed as spoken or translated to English (Whisper translates only into English). |
| Voice commands / App commands | "open settings", "expand", "collapse", and "open Discord" / "close VS Code".                   |
| Processing                    | Auto, CPU or GPU.                                                                              |

**GPU:** AMD, NVIDIA and Intel cards are used automatically when the graphics driver supports
Vulkan. You need no SDK.

## Connect Claude Code (animations)

The `claudefriend-bridge` plugin tells ClaudeFriend what Claude Code is doing, so the island
can show the matching animation (git push, tests, builds, permission prompts, limits, ...).

**Needs:** Claude Code 2.1.275 or later and Node 18+ on your PATH (the hooks run `node`).

**1. Install the plugin.** In Claude Code:

```
/plugin install claudefriend-bridge --marketplace leet-syndicate/claudefriend
```

Or from a clone, for one session: `claude --plugin-dir ./plugin`.

**2. Add the status line (optional, but needed for 5h/7d limits, effort, context and model
changes).** Plugins cannot set the status line, so point it at `bridge.mjs` in
`~/.claude/settings.json` (use the real path of your clone or a copy of the file):

```json
{
  "statusLine": {
    "type": "command",
    "command": "node C:/path/to/ClaudeFriend/plugin/scripts/bridge.mjs"
  }
}
```

Already have a status line? Keep it: set the environment variable `CLAUDEFRIEND_CHAIN` to your
existing command. The bridge runs it and prints its output, so you lose nothing.

**3. Check that it works.** Start Claude Code and let it run any command, then look at
`%USERPROFILE%\.claude\claudefriend\sessions\<session_id>.json`. `activity.anim` is the GIF it
picked, e.g. `git/git_pr.gif`. For a full trace of every event set `CLAUDEFRIEND_LOG=<file>`.

**Uninstall:** `/plugin uninstall claudefriend-bridge` and remove the `statusLine` entry.

Details, the state file format and the test suites are in [`plugin/README.md`](plugin/README.md).

## Build from source

Needs Node, [pnpm](https://pnpm.io), Rust (MSVC toolchain) and WebView2.

```
pnpm install
pnpm tauri dev      # run the app
pnpm check          # typecheck + lint + format check
cargo clippy        # in src-tauri
```

**Dictation engine** (the C++ part). Needs CMake and the MSVC Build Tools:

```
pnpm native:build   # fetches whisper.cpp v1.9.6; output in native/b
pnpm native:model   # downloads the ~190 MB multilingual model (ggml-small-q5_1)
```

For GPU support when building, install the [Vulkan SDK](https://vulkan.lunarg.com/)
(`winget install KhronosGroup.VulkanSDK`). Without it the engine is CPU only.

The engine's internal layout is described in [`native/dictation/README.md`](native/dictation/README.md).
Before opening a pull request read [CONTRIBUTING.md](CONTRIBUTING.md).

## Updates and releases

The app checks GitHub releases at launch and every 6 hours. Updates are verified against the
public key in `src-tauri/tauri.conf.json`, so only releases signed with the matching private
key are accepted.

**Maintainers, one-time setup:** the private key lives in `%USERPROFILE%\.tauri\claudefriend.key`
(never commit it). Add its contents as the repository secret `TAURI_SIGNING_PRIVATE_KEY`
(Settings > Secrets and variables > Actions).

**To release:** raise `version` in `package.json`, `src-tauri/Cargo.toml` and
`src-tauri/tauri.conf.json` (same number), then

```
git tag vX.Y.Z && git push --tags
```

The workflow in `.github/workflows/release.yml` builds, signs and publishes the release with
`latest.json`.

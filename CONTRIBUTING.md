# Contributing to ClaudeFriend

Thank you for helping. This page tells you how to get started, what a good change looks
like, and what to avoid. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md),
and your contributions are licensed under the [Apache License 2.0](LICENSE).

## Getting started

1. **Fork and clone** the repository, then create a branch from `main`:
   `git switch -c fix/short-description`.
2. **Install** Node, [pnpm](https://pnpm.io), Rust (MSVC toolchain) and WebView2, then run
   `pnpm install`.
3. **Run the app:** `pnpm tauri dev`.
4. **Dictation work** also needs the native engine (CMake + MSVC Build Tools):
   `pnpm native:build`, then `pnpm native:model`. See [INSTALL.md](INSTALL.md) for details.
5. Make your change, run the checks below, and open a pull request.

For anything bigger than a small fix, **open an issue first** and wait for a reply. It saves
you from writing something we cannot merge.

## Project layout

| Path                    | What lives there                                                                  |
| ----------------------- | --------------------------------------------------------------------------------- |
| `src/features/<name>/`  | React UI, one folder per feature, split into `components/` and `hooks/`           |
| `src-tauri/src/`        | Rust: `commands/` (thin Tauri commands), `services/<domain>/` (logic), `windows/` |
| `native/dictation/src/` | C++ dictation engine: hotkey, microphone, Whisper, typing                         |
| `plugin/`               | The Claude Code bridge plugin (Node, no dependencies)                             |
| `assets/`               | Animations, icons and the bundled Nerd Font                                       |

Data flows one way: the UI calls a Tauri command, Rust owns state and settings, and the C++
engine receives settings as simple tab-separated lines on stdin.

## Before you open a pull request

All of these must pass; reviewers will run them (CI checks only file length so far).

```
pnpm check                              # typecheck, lint, format, file length
cd src-tauri && cargo clippy            # when you touched Rust
pnpm native:build                       # when you touched native/dictation, then run the
                                        # engine's --selftest and extend it for new logic
```

Run `pnpm format` to fix formatting. Try the change by hand in the running app, not only
through the checks, and say in the PR what you tried.

## Code standards

### Keep it small

- **Code files stay under 100 lines** (not configuration or `plugin/`). `pnpm check` and the
  first CI job enforce it; split by responsibility, not by cutting a file in half.
- **Solve the problem asked, with the smallest change that fully works.** Do not add options,
  abstractions or "for later" code nobody asked for.
- **Reuse what exists** (a helper, a component, a pattern) before writing something new.
- **One topic per pull request.** No drive-by renames, reformatting or unrelated cleanups.
- **Do not add a dependency** for a few lines of code. A new dependency needs a reason in the
  PR: what it does, its size, its license (must be compatible with Apache 2.0) and why the
  platform or an existing dependency is not enough.
- Delete dead code instead of commenting it out.

### Finish what you start

- Update every caller, test, fixture and doc your change touches.
- New logic with a branch, loop or parser gets a test or self-check (TypeScript has none yet:
  put pure logic in plain functions so it can be tested; C++ goes in `selftest.cpp`).
- A new setting must be wired end to end: type in `src/features/settings/types.ts`, field with
  a default in `src-tauri/src/services/settings/dictation.rs`, a row in `features/settings/sections/`, and (for
  dictation) the engine command in `dictation/configure.rs` and `engine.cpp`. Unknown or missing values
  must fall back to a safe default so old `settings.json` files keep working.

### TypeScript and React

- `strict` TypeScript. No `any`, no `@ts-ignore`; narrow the type or fix it.
- Function components and hooks only. Logic that talks to Tauri lives in `api.ts` or a hook,
  not inside components.
- Style with Tailwind classes; follow the existing look (black island, `white/..` text,
  `claude` accent). Do not add CSS files or a UI kit.
- Icons come from the bundled Nerd Font (`assets/Fonts`), not hand-drawn SVGs or an extra
  icon package. Give icon-only buttons an `aria-label`, and mark decorative glyphs
  `aria-hidden`.
- Keep settings screens keyboard-usable: real `<button>`s, visible focus, `Escape` closes.
- Anything running on a timer or in a loop must clean up in its effect.

### Rust

- `cargo clippy` must be clean. Prefer `Result<_, String>` at the command boundary, with
  messages a user can read.
- Commands that wait on the engine, the network or disk are `async` and use
  `spawn_blocking`. **Never block the main thread**: it freezes every window.
- No `unwrap()` or `expect()` on anything that can fail at runtime (files, the engine, the
  network, user input).
- Validate everything that crosses a trust boundary: values sent to the engine, URLs to open,
  anything read from a web API or a file.

### C++ engine

- Follow the existing component layout; a component only uses the ones below it.
- **Never block the message loop.** A blocked loop stalls the keyboard hook and Windows then
  drops the hotkey for good. Heavy work (Whisper) runs on a worker thread.
- Shared state is touched under `lock_`. Settings arrive on another thread.
- Check microphone, memory and model errors and report them through the protocol; do not
  crash or hang.

### Privacy is a feature

- Everything runs locally, AI included (`src-tauri/src/services/ai/`). **Never send audio or
  dictated text off the computer**, with one exception: the cloud feature (`services/ai/cloud/`),
  which sends text only, is off until the user agrees to it, and never runs without a local fallback path.
- **Do not add telemetry, analytics or any network call** that sends
  user data. The only network use is the update check, Claude usage and the contributors list.
- **Never log or display what the user said**, or Claude credentials. Log counts, sizes and
  timings (see the `buzzword check:` log line).
- Voice commands must stay whole-phrase matches. Never pass spoken text to a shell.

### Comments, naming, errors

- Comment the **why**, in one line, when the code cannot show it. Do not narrate the what.
- Mark a deliberate shortcut with its limit and the trigger to upgrade it:
  `// shortcut: energy-based detection, swap in a VAD if loud rooms cause late stops`.
- Names say what a thing is or does. Constants have a unit in the name or comment
  (`kWakePauseSeconds`).
- Handle errors where you can do something useful; otherwise let them reach the user with a
  clear message. Never swallow an error silently.

## What not to do

- Do not commit secrets, tokens, `.env` files, model files, build output or `node_modules`.
- Do not reformat files you are not changing, or mix a refactor with a behavior change.
- Do not disable lint rules or checks to get a green build. Fix the cause.
- Do not rewrite `pnpm-lock.yaml` or `Cargo.lock` except when you add or update a dependency.
- Do not add large binary assets (GIFs, fonts, models) without discussing it in an issue
  first; the repository is already heavy.
- Do not paste code you did not write or cannot license under Apache 2.0, and do not submit
  AI-generated code you have not read, understood and run yourself.
- Do not force-push over review comments; push new commits so reviewers can see what changed.

## Commits and pull requests

- Commit subjects are short and in the imperative: `Fix first-run lag in settings`. Explain
  the why in the body when it is not obvious.
- Keep commits focused; a release bump is its own commit (`... (v0.3.2)`).
- In the PR, fill in the template: what changed, why, and how you tested it. Link the issue
  (`Fixes #123`). Include a screenshot or short clip for any visible change.
- Be ready to change things. Reviews are about the code, not about you.
- A maintainer merges once the checks pass and the review is resolved.

## Reporting problems

- **Bugs and ideas:** open an issue with the template. Include your version, Windows
  version and CPU or GPU. Never include what you said into the microphone.
- **Security:** do not open an issue. Follow [SECURITY.md](SECURITY.md).

## License

By submitting a contribution you agree it is licensed under the Apache License 2.0, as
described in section 5 of the [license](LICENSE).

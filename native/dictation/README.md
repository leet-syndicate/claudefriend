# Dictation engine

A separate C++ process: global hotkey, microphone, local Whisper (whisper.cpp) and typing into
the focused app. Rust only starts it, sends it settings as tab-separated lines on stdin, and
relays its state. Build and setup: see [INSTALL.md](../../INSTALL.md#build-from-source).

## Layout (`src`)

One static library per component (see `cmake/component.cmake`); a component only uses the
ones below it.

```
core/    protocol (stdin/stdout lines), text (UTF-8/16), system (cores, CPU load, memory)
audio/   recorder (microphone capture), devices (microphone list)
speech/  transcriber (Whisper), gpu (backend loading, GPU choice), wav (dev check loader)
input/   hotkey (combo parsing), typer (types or pastes text into the focused app)
voice/   commands (whole-phrase voice commands)
app/     engine (hotkey -> record -> transcribe -> type), cli (--selftest, --transcribe, ...)
```

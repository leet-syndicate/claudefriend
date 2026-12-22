use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{self, Receiver};
use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Manager};

use super::state::{emit, DictationState};
use crate::services::devlog;
use crate::services::settings::{DictationSettings, OutputLanguage};
use crate::services::voice_commands;

const MODEL_FILE: &str = "ggml-small-q5_1.bin";

const ENGINE_EXE: &str = "claudefriend-dictation.exe";
const MODEL_URL: &str =
    "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin";

/// The installer puts the engine in `engine/` beside the app; a dev build uses native/b/Release.
fn engine_path() -> PathBuf {
    let installed = std::env::current_exe()
        .ok()
        .and_then(|exe| Some(exe.parent()?.join("engine").join(ENGINE_EXE)));
    match installed {
        Some(path) if path.exists() => path,
        _ => PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../native/b/Release")
            .join(ENGINE_EXE),
    }
}

/// Downloads the speech model (~190 MB) on first use; only a complete file gets the real name.
fn download_model(target: &std::path::Path) -> Result<(), String> {
    let fail = |e: &dyn std::fmt::Display| format!("Couldn't download the speech model: {e}");
    std::fs::create_dir_all(target.parent().ok_or("Bad model path")?).map_err(|e| fail(&e))?;
    let mut response = reqwest::blocking::get(MODEL_URL)
        .and_then(|r| r.error_for_status())
        .map_err(|e| fail(&e))?;
    let part = target.with_extension("part");
    let mut file = std::fs::File::create(&part).map_err(|e| fail(&e))?;
    std::io::copy(&mut response, &mut file).map_err(|e| fail(&e))?;
    std::fs::rename(&part, target).map_err(|e| fail(&e))
}

/// The engine command with its pipes set up and no console window.
pub fn command() -> Result<Command, String> {
    let exe = engine_path();
    if !exe.exists() {
        return Err("Dictation engine isn't built - reinstall ClaudeFriend".into());
    }
    let mut cmd = Command::new(exe);
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    Ok(cmd)
}

pub struct Engine {
    child: Child,
    stdin: ChildStdin,
    acks: Receiver<String>,
}

impl Engine {
    pub fn spawn(app: &AppHandle) -> Result<Self, String> {
        let model = app
            .path()
            .app_local_data_dir()
            .map_err(|e| e.to_string())?
            .join("models")
            .join(MODEL_FILE);
        if !model.exists() {
            download_model(&model)?;
        }

        let mut child = command()?
            .spawn()
            .map_err(|e| format!("Couldn't start dictation: {e}"))?;
        devlog::log("engine", format!("spawned pid {}", child.id()));
        if let Some(stderr) = child.stderr.take() {
            // Always drained (a full pipe would block the engine); printed only when debugging.
            thread::spawn(move || {
                for line in BufReader::new(stderr).lines().map_while(Result::ok) {
                    if !line.contains("auto-stop: level") {
                        devlog::log("engine", line);
                    }
                }
            });
        }
        let stdin = child.stdin.take().ok_or("Dictation engine has no input")?;
        let stdout = child
            .stdout
            .take()
            .ok_or("Dictation engine has no output")?;
        let (acks_tx, acks) = mpsc::channel();
        let app = app.clone();
        thread::spawn(move || relay_output(stdout, &app, &acks_tx));

        let mut engine = Engine { child, stdin, acks };
        engine.send(&format!("model\t{}", model.display()))?;
        Ok(engine)
    }

    fn send(&mut self, line: &str) -> Result<(), String> {
        writeln!(self.stdin, "{line}")
            .and_then(|()| self.stdin.flush())
            .map_err(|_| "Dictation engine stopped".to_string())
    }

    /// Registers the hotkey; fails with the engine's reason if another app owns it.
    pub fn enable(&mut self, settings: &DictationSettings) -> Result<(), String> {
        let microphone = settings.microphone.as_deref().unwrap_or("");
        self.send(&format!("mic\t{microphone}"))?;
        self.send(&format!("exclusive\t{}", u8::from(settings.exclusive_mic)))?;
        self.send(&format!("mode\t{}", settings.mode.as_str()))?;
        self.send(&format!(
            "language\t{}",
            safe_language(&settings.spoken_language)
        ))?;
        let translate = settings.output == OutputLanguage::English;
        self.send(&format!("translate\t{}", u8::from(translate)))?;
        self.send(&format!("compute\t{}", settings.compute.as_str()))?;
        self.send(&format!("commands\t{}", u8::from(settings.voice_commands)))?;
        self.send(&format!("appcommands\t{}", u8::from(settings.app_commands)))?;
        self.send(&format!("natural\t{}", u8::from(settings.natural_speech)))?;
        let format = if settings.ai_formatting {
            pick(&settings.writing_style, &["casual", "keep", "formal"])
        } else {
            "off"
        };
        self.send(&format!("format\t{format}"))?;
        let developer = settings.developer_mode;
        self.send(&format!("developer\t{}", u8::from(developer)))?;
        self.send(&format!("devcode\t{}", u8::from(developer && settings.dev_code)))?;
        self.send(&format!("devprompt\t{}", u8::from(developer && settings.dev_prompt)))?;
        self.send(&format!("vocabulary\t{}", vocabulary_line(&settings.dev_vocabulary)))?;
        self.send(&format!("autostop\t{}", u8::from(settings.auto_stop)))?;
        let buzzword: String = settings.buzzword.chars().filter(|c| !c.is_control()).collect();
        self.send(&format!("buzzword\t{}", buzzword.trim()))?;
        self.send(&format!(
            "autostopspeed\t{}",
            pick(&settings.auto_stop_speed, &["quick", "balanced", "patient"])
        ))?;
        self.send(&format!(
            "buzzwordmatch\t{}",
            pick(&settings.buzzword_match, &["strict", "normal", "lenient"])
        ))?;
        self.send(&format!("hotkey\t{}", safe_hotkey(&settings.hotkey)))?;
        self.send("enable")?;
        let ack = self
            .acks
            .recv_timeout(Duration::from_secs(3))
            .map_err(|_| "Dictation engine didn't respond".to_string())?;
        match ack.split('\t').collect::<Vec<_>>().as_slice() {
            ["ack", "enable", "ok"] => Ok(()),
            ["ack", "enable", "error", message] => Err((*message).to_string()),
            _ => Err("Unexpected reply from dictation engine".into()),
        }
    }

    pub fn is_alive(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(None))
    }

    pub fn shutdown(mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn relay_output(stdout: impl std::io::Read, app: &AppHandle, acks: &mpsc::Sender<String>) {
    for line in BufReader::new(stdout).lines().map_while(Result::ok) {
        devlog::count_event();
        devlog::log("engine>", line.replace('\t', " | "));
        match line.split_once('\t') {
            Some(("state", "listening")) => emit(app, DictationState::Listening),
            Some(("state", "transcribing")) => emit(app, DictationState::Transcribing),
            Some(("state", "idle")) => emit(app, DictationState::Idle),
            Some(("error", message)) => emit(
                app,
                DictationState::Error {
                    message: message.into(),
                },
            ),
            Some(("command", id)) => voice_commands::run(app, id),
            Some(("ack", _)) => {
                let _ = acks.send(line);
            }
            _ => {}
        }
    }
    devlog::log("engine", "output closed: the engine process exited");
    emit(app, DictationState::Idle);
}

/// Language codes go into a tab/newline-separated protocol; anything odd falls back to auto-detect.
/// Keeps the protocol line clean; the engine does the real validation.
fn safe_hotkey(combo: &str) -> &str {
    if combo
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'+')
    {
        combo
    } else {
        "Ctrl+Shift+D"
    }
}

/// One protocol line, capped: the text also ends up in a prompt.
fn vocabulary_line(text: &str) -> String {
    let terms: Vec<String> = text
        .split(['\n', ','])
        .map(|t| t.chars().filter(|c| !c.is_control() && !"<>".contains(*c)).collect::<String>())
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
        .collect();
    terms.join(", ").chars().take(1500).collect()
}

#[cfg(test)]
mod tests {
    #[test]
    fn vocabulary_is_one_clean_line() {
        let line = super::vocabulary_line(" ClaudeFriend\r\nggml,\t,<x>\n\n");
        assert_eq!(line, "ClaudeFriend, ggml, x");
        assert_eq!(super::vocabulary_line(&"a".repeat(5000)).len(), 1500);
    }
}

/// The value if it is one of the allowed words, otherwise the middle one.
fn pick<'a>(value: &str, allowed: &[&'a str]) -> &'a str {
    allowed
        .iter()
        .find(|a| **a == value)
        .copied()
        .unwrap_or(allowed[1])
}

fn safe_language(code: &str) -> &str {
    let valid =
        (2..=8).contains(&code.len()) && code.bytes().all(|b| b.is_ascii_lowercase() || b == b'-');
    if valid || code == "auto" {
        code
    } else {
        "auto"
    }
}

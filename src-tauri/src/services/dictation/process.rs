use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{self, Receiver};
use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Manager};

use super::state::{emit, DictationState};
use crate::services::settings::{DictationSettings, OutputLanguage};
use crate::services::voice_commands;

const MODEL_FILE: &str = "ggml-small-q5_1.bin";

/// shortcut: dev build location; bundle the exe as a Tauri sidecar when packaging.
fn engine_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../native/b/Release/claudefriend-dictation.exe")
}

/// The engine command with its pipes set up and no console window.
pub fn command() -> Result<Command, String> {
    let exe = engine_path();
    if !exe.exists() {
        return Err("Dictation engine isn't built (run: pnpm native:build)".into());
    }
    let mut cmd = Command::new(exe);
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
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
            return Err("Speech model missing (run: pnpm native:model)".into());
        }

        let mut child = command()?
            .spawn()
            .map_err(|e| format!("Couldn't start dictation: {e}"))?;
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
        self.send(&format!("mode\t{}", settings.mode.as_str()))?;
        self.send(&format!(
            "language\t{}",
            safe_language(&settings.spoken_language)
        ))?;
        let translate = settings.output == OutputLanguage::English;
        self.send(&format!("translate\t{}", u8::from(translate)))?;
        self.send(&format!("compute\t{}", settings.compute.as_str()))?;
        self.send(&format!("commands\t{}", u8::from(settings.voice_commands)))?;
        self.send(&format!("autostop\t{}", u8::from(settings.auto_stop)))?;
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

fn safe_language(code: &str) -> &str {
    let valid =
        (2..=8).contains(&code.len()) && code.bytes().all(|b| b.is_ascii_lowercase() || b == b'-');
    if valid || code == "auto" {
        code
    } else {
        "auto"
    }
}

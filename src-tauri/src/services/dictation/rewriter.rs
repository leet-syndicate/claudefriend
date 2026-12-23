use std::io::Write;
use std::process::ChildStdin;
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};
use std::thread;

use tauri::{AppHandle, Manager};

use super::state::{emit, DictationState};
use super::DictationService;
use crate::services::ai::AiService;
use crate::services::devlog;

/// The engine's input, shared by settings, pings and rewritten text.
pub type Input = Arc<Mutex<ChildStdin>>;

pub fn write_line(input: &Input, line: &str) -> Result<(), String> {
    let mut pipe = input.lock().unwrap_or_else(|e| e.into_inner());
    writeln!(pipe, "{line}")
        .and_then(|()| pipe.flush())
        .map_err(|_| "Dictation engine stopped".to_string())
}

/// Newlines can't travel in a line protocol; the engine reverses this.
fn escape(text: &str) -> String {
    text.replace('\\', "\\\\")
        .replace('\n', "\\n")
        .replace('\r', "")
}

/// One worker per engine, so texts are typed in the order they were spoken.
pub fn spawn(app: AppHandle, input: Input) -> Sender<String> {
    let (send, receive) = mpsc::channel::<String>();
    thread::spawn(move || {
        for raw in receive {
            let started = std::time::Instant::now();
            let settings = app.state::<DictationService>().settings();
            let result =
                settings.map_or_else(|| Ok(raw.clone()), |s| AiService::rewrite(&app, &s, &raw));
            let text = result.unwrap_or_else(|reason| {
                devlog::log("ai", format!("rewrite failed: {reason}"));
                let message = "AI edit failed, typed as spoken".to_string();
                emit(&app, DictationState::Error { message });
                raw
            });
            // Sizes and timings only, never the words.
            devlog::log(
                "ai",
                format!(
                    "{} bytes out in {} ms",
                    text.len(),
                    started.elapsed().as_millis()
                ),
            );
            let _ = write_line(&input, &format!("type\t{}", escape(&text)));
        }
    });
    send
}

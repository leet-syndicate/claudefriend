use std::io::{BufRead, BufReader};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc;

use tauri::{AppHandle, Emitter};

use super::state::{emit, DictationState};
use crate::services::{devlog, voice_commands};

pub(super) fn relay_output(
    stdout: impl std::io::Read,
    app: &AppHandle,
    acks: &mpsc::Sender<String>,
    missed: &AtomicU32,
    texts: &mpsc::Sender<String>,
) {
    for line in BufReader::new(stdout).lines().map_while(Result::ok) {
        if line == "pong" {
            missed.store(0, Ordering::Relaxed);
            continue;
        }
        devlog::count_event();
        // Before the log below: dictated text is never written anywhere.
        if let Some(("rewrite", text)) = line.split_once('\t') {
            let _ = texts.send(text.to_string());
            continue;
        }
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
            Some(("mic", state)) => mic_silent(app, state == "silent"),
            Some(("ack", _)) => {
                let _ = acks.send(line);
            }
            _ => {}
        }
    }
    devlog::log("engine", "output closed: the engine process exited");
    mic_silent(app, false);
    emit(app, DictationState::Idle);
}

fn mic_silent(app: &AppHandle, silent: bool) {
    let _ = app.emit("mic-silent", silent);
}

use tauri::{AppHandle, Emitter, Manager};

use crate::services::dictation::{emit, DictationState};
use crate::services::spotify;
use crate::windows;

mod apps;

/// Runs a voice command recognized by the dictation engine (ids come from the engine).
pub fn run(app: &AppHandle, id: &str) {
    if let Some((kind, name)) = id.split_once('\t') {
        if kind == "spotify" {
            return play(app, name);
        }
        return apps::run(app, kind, name);
    }
    match id {
        "open_settings" => {
            if let Err(e) = windows::settings::open(app) {
                eprintln!("voice command failed: {e}");
            }
        }
        "close_settings" => {
            if let Some(window) = app.get_webview_window("settings") {
                let _ = window.close();
            }
        }
        // The island's open/closed state lives in the page, so hand these to it.
        "expand" | "collapse" => {
            let _ = app.emit_to("island", "voice-command", id);
        }
        other => eprintln!("unknown voice command: {other}"),
    }
}

/// Own thread: network calls must not stall the engine's output.
fn play(app: &AppHandle, command: &str) {
    let (app, command) = (app.clone(), command.to_string());
    std::thread::spawn(move || {
        if let Err(message) = spotify::run(&app, &command) {
            eprintln!("voice command failed: {message}");
            emit(&app, DictationState::Error { message });
        }
    });
}

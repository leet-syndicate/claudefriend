use serde::Serialize;
use tauri::{AppHandle, Emitter};

pub const EVENT: &str = "dictation-state";

#[derive(Clone, Serialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum DictationState {
    Idle,
    Listening,
    Transcribing,
    Error { message: String },
}

pub fn emit(app: &AppHandle, state: DictationState) {
    crate::services::devlog::count_event();
    if let Err(e) = app.emit(EVENT, state) {
        eprintln!("failed to emit dictation state: {e}");
    }
}

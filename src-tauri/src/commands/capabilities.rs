use crate::services::capabilities::{detect, Capabilities};

#[tauri::command]
pub fn get_dictation_capabilities() -> Capabilities {
    detect()
}

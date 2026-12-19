use crate::services::microphones::{list_input_devices, Microphone};

#[tauri::command]
pub fn list_microphones() -> Vec<Microphone> {
    list_input_devices()
}

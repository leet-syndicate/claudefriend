use crate::services::devlog;
use crate::services::dictation::{list_input_devices, Microphone};

/// async + spawn_blocking for the same reason as the capabilities command: it launches the engine.
#[tauri::command]
pub async fn list_microphones() -> Vec<Microphone> {
    let started = std::time::Instant::now();
    let devices = tauri::async_runtime::spawn_blocking(list_input_devices)
        .await
        .unwrap_or_default();
    devlog::log(
        "settings",
        format!(
            "list_microphones took {} ms ({} devices)",
            started.elapsed().as_millis(),
            devices.len()
        ),
    );
    devices
}

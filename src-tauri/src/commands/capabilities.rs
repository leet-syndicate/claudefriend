use crate::services::capabilities::{detect, Capabilities};
use crate::services::devlog;

/// async + spawn_blocking: this launches the engine, which can take seconds on the first run
/// after an install (virus scan, GPU driver start-up); a plain command would freeze the whole app.
#[tauri::command]
pub async fn get_dictation_capabilities() -> Capabilities {
    let started = std::time::Instant::now();
    let capabilities = tauri::async_runtime::spawn_blocking(detect)
        .await
        .unwrap_or(Capabilities { gpu: None });
    devlog::log("settings", format!("capabilities took {} ms (gpu={:?})", started.elapsed().as_millis(), capabilities.gpu));
    capabilities
}

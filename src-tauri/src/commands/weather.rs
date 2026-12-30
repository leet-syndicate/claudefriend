use tauri::AppHandle;

use crate::services::weather;

/// async + spawn_blocking: this waits on the network.
#[tauri::command]
pub async fn get_weather(app: AppHandle) -> Result<Option<u64>, String> {
    tauri::async_runtime::spawn_blocking(move || weather::current(&app))
        .await
        .map_err(|e| e.to_string())?
}

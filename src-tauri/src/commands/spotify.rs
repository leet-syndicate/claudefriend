use crate::services::spotify::auth;

#[tauri::command]
pub fn spotify_connected() -> bool {
    auth::connected()
}

/// async + spawn_blocking: waits up to three minutes for the user to approve in the browser.
#[tauri::command]
pub async fn spotify_connect(client_id: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || auth::connect(client_id.trim()))
        .await
        .map_err(|e| e.to_string())?
}

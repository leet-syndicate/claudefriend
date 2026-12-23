use serde::Serialize;
use tauri::{AppHandle, Manager};

use crate::services::ai::{self, cloud};
use crate::services::dictation::DictationService;
use crate::services::settings::CloudSettings;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CloudStatus {
    /// The exact address text would be sent to; `None` if the entered one isn't acceptable.
    url: Option<String>,
    has_key: bool,
    used_this_month: u64,
}

#[tauri::command]
pub fn cloud_status(app: AppHandle, cloud: CloudSettings) -> Result<CloudStatus, String> {
    let url = cloud::base_url(&cloud);
    Ok(CloudStatus {
        has_key: url.as_deref().and_then(cloud::key::read).is_some(),
        used_this_month: cloud::usage::used(&ai::data_dir(&app)?),
        url,
    })
}

/// Stores the key for this address in Windows Credential Manager; empty removes it.
#[tauri::command]
pub async fn set_cloud_key(
    app: AppHandle,
    cloud: CloudSettings,
    key: String,
) -> Result<(), String> {
    let url = cloud::base_url(&cloud).ok_or("Enter an https:// address first")?;
    cloud::key::write(&url, key.trim())?;
    tauri::async_runtime::spawn_blocking(move || app.state::<DictationService>().refresh(&app))
        .await
        .map_err(|e| e.to_string())?
}

/// Sends the key, never any text. Also the connection test.
#[tauri::command]
pub async fn list_cloud_models(cloud: CloudSettings) -> Result<Vec<String>, String> {
    let url = cloud::base_url(&cloud).ok_or("Enter an https:// address first")?;
    let key = cloud::key::read(&url).unwrap_or_default();
    tauri::async_runtime::spawn_blocking(move || cloud::models::list(&url, &key))
        .await
        .map_err(|e| e.to_string())?
}

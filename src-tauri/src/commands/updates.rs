use tauri::{AppHandle, State};

use crate::services::updater::{self, UpdateInfo, UpdateState};

#[tauri::command]
pub fn get_update_status(state: State<UpdateState>) -> Option<UpdateInfo> {
    state.get()
}

#[tauri::command]
pub async fn check_for_update(app: AppHandle) -> Result<Option<UpdateInfo>, String> {
    updater::check(&app).await
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    updater::install(&app).await
}

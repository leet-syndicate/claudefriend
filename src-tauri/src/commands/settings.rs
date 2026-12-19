use tauri::{AppHandle, State};

use crate::services::dictation::DictationService;
use crate::services::settings::{self, Settings};
use crate::windows;

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<Settings, String> {
    Ok(settings::load(&settings::path(&app)?))
}

#[tauri::command]
pub fn set_settings(
    app: AppHandle,
    dictation: State<DictationService>,
    settings: Settings,
) -> Result<(), String> {
    // Apply first: if the hotkey can't be registered, nothing is saved and the UI rolls back.
    dictation.apply(&app, &settings.dictation)?;
    settings::save(&settings::path(&app)?, &settings)
}

// async: Tauri creates windows from async commands to avoid a deadlock on Windows.
#[tauri::command]
pub async fn open_settings_window(app: AppHandle) -> Result<(), String> {
    windows::settings::open(&app).map_err(|e| e.to_string())
}

/// The settings page calls this after its first paint; until then the window stays hidden.
#[tauri::command]
pub fn settings_ready(app: AppHandle) -> Result<(), String> {
    windows::settings::reveal(&app).map_err(|e| e.to_string())
}

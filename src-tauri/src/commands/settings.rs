use tauri::{AppHandle, Manager};

use crate::services::devlog;
use crate::services::dictation::DictationService;
use crate::services::settings::{self, Settings};
use crate::windows;

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<Settings, String> {
    Ok(settings::load(&settings::path(&app)?))
}

/// async + spawn_blocking: applying settings starts the engine and waits for it, and the first
/// enable downloads the speech model (~190 MB); on the main thread that would freeze every window.
#[tauri::command]
pub async fn set_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let started = std::time::Instant::now();
        let d = &settings.dictation;
        // Apply first: if the hotkey can't be registered, nothing is saved and the UI rolls back.
        let result = app.state::<DictationService>().apply(&app, d);
        devlog::log(
            "settings",
            format!(
                "set_settings: enabled={} mode={} hotkey={} buzzword={} appCommands={} -> {} in {} ms",
                d.enabled,
                d.mode.as_str(),
                d.hotkey,
                !d.buzzword.is_empty(),
                d.app_commands,
                result.as_ref().map_or_else(|e| format!("FAILED: {e}"), |()| "ok".into()),
                started.elapsed().as_millis()
            ),
        );
        result?;
        settings::save(&settings::path(&app)?, &settings)
    })
    .await
    .map_err(|e| e.to_string())?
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

/// Opens a GitHub page in the default browser. Only github.com links: the page text comes from a web API.
#[tauri::command]
pub fn open_github_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://github.com/")
        || url.chars().any(|c| c.is_whitespace() || c.is_control())
    {
        return Err("Only github.com links can be opened".into());
    }
    std::process::Command::new("explorer")
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

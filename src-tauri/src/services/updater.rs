use std::sync::Mutex;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::UpdaterExt;

const FIRST_CHECK_DELAY: Duration = Duration::from_secs(15);
const CHECK_EVERY: Duration = Duration::from_secs(6 * 60 * 60);

#[derive(Clone, Serialize)]
pub struct UpdateInfo {
    pub version: String,
    pub notes: Option<String>,
}

/// The newest update found so far, shared by every window.
#[derive(Default)]
pub struct UpdateState(Mutex<Option<UpdateInfo>>);

impl UpdateState {
    pub fn get(&self) -> Option<UpdateInfo> {
        self.0.lock().unwrap_or_else(|e| e.into_inner()).clone()
    }

    fn set(&self, info: Option<UpdateInfo>) {
        *self.0.lock().unwrap_or_else(|e| e.into_inner()) = info;
    }
}

/// Asks GitHub whether a newer signed release exists; remembers and announces it if so.
pub async fn check(app: &AppHandle) -> Result<Option<UpdateInfo>, String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?;
    let info = update.map(|u| UpdateInfo {
        version: u.version,
        notes: u.body,
    });
    app.state::<UpdateState>().set(info.clone());
    if info.is_some() {
        let _ = app.emit("update-available", info.clone());
    }
    Ok(info)
}

/// Downloads the update (the plugin verifies its signature), installs it and restarts the app.
pub async fn install(app: &AppHandle) -> Result<(), String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?
        .ok_or("Already up to date")?;
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    app.restart()
}

/// Quietly checks at launch and every few hours; failures (offline, no release yet) are ignored.
pub fn spawn_background_check(app: AppHandle) {
    std::thread::spawn(move || {
        std::thread::sleep(FIRST_CHECK_DELAY);
        loop {
            if let Err(message) = tauri::async_runtime::block_on(check(&app)) {
                eprintln!("update check failed: {message}");
            }
            std::thread::sleep(CHECK_EVERY);
        }
    });
}

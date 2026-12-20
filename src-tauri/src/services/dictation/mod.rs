mod process;
mod state;

use std::sync::Mutex;

use tauri::AppHandle;

use crate::services::settings::DictationSettings;
pub use process::command;
use process::Engine;

/// Runs the C++ dictation engine (hotkey, microphone, Whisper, typing) as a child
/// process while dictation is enabled, and relays its state to the UI.
#[derive(Default)]
pub struct DictationService(Mutex<Option<Engine>>);

impl DictationService {
    pub fn apply(&self, app: &AppHandle, settings: &DictationSettings) -> Result<(), String> {
        let mut slot = self.0.lock().unwrap_or_else(|e| e.into_inner());
        if !settings.enabled {
            if let Some(engine) = slot.take() {
                engine.shutdown();
            }
            return Ok(());
        }
        if slot.as_mut().is_some_and(|e| !e.is_alive()) {
            crate::services::devlog::log("engine", "found dead, will respawn");
            *slot = None;
        }
        if slot.is_none() {
            *slot = Some(Engine::spawn(app)?);
        }
        let result = match slot.as_mut() {
            Some(engine) => engine.enable(settings),
            None => Err("Dictation engine unavailable".to_string()),
        };
        if result.is_err() {
            if let Some(engine) = slot.take() {
                engine.shutdown();
            }
        }
        result
    }
}

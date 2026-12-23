mod capabilities;
mod command;
mod configure;
mod devices;
mod engine;
mod model;
mod relay;
mod sanitize;
mod state;
mod supervisor;

use std::sync::{Mutex, MutexGuard};

use tauri::AppHandle;

use crate::services::settings::DictationSettings;
pub use capabilities::{detect, Capabilities};
pub use command::command;
pub use devices::{list_input_devices, Microphone};
use engine::Engine;

/// Runs the C++ dictation engine (hotkey, microphone, Whisper, typing) as a child
/// process while dictation is enabled, and relays its state to the UI.
#[derive(Default)]
pub struct DictationService(Mutex<Slot>);

#[derive(Default)]
pub(super) struct Slot {
    engine: Option<Engine>,
    /// The settings the engine should be running with; `None` while dictation is off.
    wanted: Option<DictationSettings>,
}

impl DictationService {
    pub(super) fn slot(&self) -> MutexGuard<'_, Slot> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// A change that fails leaves the previous settings wanted, so the supervisor restores them.
    pub fn apply(&self, app: &AppHandle, settings: &DictationSettings) -> Result<(), String> {
        let mut slot = self.slot();
        if !settings.enabled {
            slot.wanted = None;
            if let Some(engine) = slot.engine.take() {
                engine.shutdown();
            }
            return Ok(());
        }
        start(app, &mut slot.engine, settings)?;
        slot.wanted = Some(settings.clone());
        Ok(())
    }

    /// At launch: wanted even if this first start fails.
    pub fn restore(&self, app: &AppHandle, settings: &DictationSettings) -> Result<(), String> {
        self.slot().wanted = settings.enabled.then(|| settings.clone());
        self.apply(app, settings)
    }
}

/// Sends the settings to a running engine, spawning one first if needed.
fn start(
    app: &AppHandle,
    slot: &mut Option<Engine>,
    settings: &DictationSettings,
) -> Result<(), String> {
    if slot.as_mut().is_some_and(|e| !e.is_healthy()) {
        if let Some(engine) = slot.take() {
            engine.shutdown();
        }
    }
    let engine = match slot {
        Some(engine) => engine,
        None => slot.insert(Engine::spawn(app)?),
    };
    let result = engine.enable(settings);
    if result.is_err() {
        if let Some(engine) = slot.take() {
            engine.shutdown();
        }
    }
    result
}

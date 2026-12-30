mod capabilities;
mod command;
mod configure;
mod devices;
mod engine;
mod model;
mod relay;
mod rewriter;
mod sanitize;
mod start;
mod state;
mod supervisor;

use std::sync::{Mutex, MutexGuard};

use tauri::{AppHandle, Manager};

use crate::services::ai::AiService;
use crate::services::settings::DictationSettings;
pub use capabilities::{detect, Capabilities};
pub use command::command;
pub use devices::{list_input_devices, Microphone};
use engine::Engine;
use start::start;
pub use state::{emit, DictationState};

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
            app.state::<AiService>().stop();
            return Ok(());
        }
        start(app, &mut slot.engine, settings)?;
        slot.wanted = Some(settings.clone());
        Ok(())
    }

    /// The settings dictation is running with.
    pub(super) fn settings(&self) -> Option<DictationSettings> {
        self.slot().wanted.clone()
    }

    /// After a model was installed or removed: tell the engine and (un)load it.
    pub fn refresh(&self, app: &AppHandle) -> Result<(), String> {
        match self.settings() {
            Some(settings) => self.apply(app, &settings),
            None => Ok(()),
        }
    }

    /// At launch: wanted even if this first start fails.
    pub fn restore(&self, app: &AppHandle, settings: &DictationSettings) -> Result<(), String> {
        self.slot().wanted = settings.enabled.then(|| settings.clone());
        self.apply(app, settings)
    }
}

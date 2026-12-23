use std::thread;
use std::time::Duration;

use tauri::{AppHandle, Manager};

use super::engine::Engine;
use super::state::{emit, DictationState};
use super::{start, DictationService};
use crate::services::devlog;

const CHECK_EVERY: Duration = Duration::from_secs(5);

impl DictationService {
    /// Restarts a wanted engine that is missing, dead or hung. `None` if there was nothing to do.
    fn revive(&self, app: &AppHandle) -> Option<Result<(), String>> {
        let mut slot = self.slot();
        let settings = slot.wanted.clone()?;
        if slot.engine.as_mut().is_some_and(Engine::is_healthy) {
            return None;
        }
        devlog::log("supervisor", "dictation engine is down, restarting it");
        if let Some(engine) = slot.engine.take() {
            engine.shutdown();
        }
        Some(start(app, &mut slot.engine, &settings))
    }

    pub fn supervise(app: AppHandle) {
        thread::spawn(move || {
            let mut failures = 0u32;
            loop {
                // Back off while it keeps failing: 5 s, 10 s, ... up to a minute.
                thread::sleep(CHECK_EVERY * (failures + 1).min(12));
                match app.state::<DictationService>().revive(&app) {
                    Some(Err(message)) => {
                        eprintln!("dictation restart failed: {message}");
                        if failures == 0 {
                            emit(&app, DictationState::Error { message });
                        }
                        failures += 1;
                    }
                    _ => failures = 0,
                }
            }
        });
    }
}

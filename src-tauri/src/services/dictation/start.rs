use tauri::{AppHandle, Manager};

use super::engine::Engine;
use super::model;
use crate::services::ai::{self, AiService};
use crate::services::settings::DictationSettings;

/// Sends the settings to a running engine, spawning one first if needed.
pub(super) fn start(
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
    let ai_ready = ai::available(app, settings);
    let speech = model::ensure(app, &settings.ai.speech_model)?;
    let result = engine
        .send(&format!("model\t{}", speech.display()))
        .and_then(|()| engine.enable(settings, ai_ready));
    if result.is_err() {
        if let Some(engine) = slot.take() {
            engine.shutdown();
        }
    } else {
        app.state::<AiService>().sync(app, settings);
    }
    result
}

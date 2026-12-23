use std::path::PathBuf;
use std::sync::atomic::AtomicBool;

use tauri::AppHandle;

use crate::services::ai::{self, Kind};

/// The chosen speech model, or any installed one; downloads the default on first use.
pub fn ensure(app: &AppHandle, chosen: &str) -> Result<PathBuf, String> {
    if let Some(model) = ai::active_model(app, Kind::Speech, chosen) {
        return ai::model_path(app, model);
    }
    let model = ai::find("whisper-small").ok_or("No default speech model")?;
    ai::install(app, model, &AtomicBool::new(false), &mut |_, _| {})
        .map_err(|e| format!("Couldn't download the speech model: {e}"))?;
    ai::model_path(app, model)
}

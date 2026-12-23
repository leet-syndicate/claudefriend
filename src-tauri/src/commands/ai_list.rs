use serde::Serialize;
use tauri::AppHandle;

use crate::services::ai::{self, Kind, Model};
use crate::services::dictation::detect;

#[derive(Serialize)]
pub struct ModelInfo {
    id: &'static str,
    kind: &'static str,
    name: &'static str,
    note: &'static str,
    size: u64,
    installed: bool,
    recommended: Option<&'static str>,
    speed: Option<ai::stats::Speed>,
}

/// async + spawn_blocking: finding the hardware launches the engine.
#[tauri::command]
pub async fn list_ai_models(app: AppHandle) -> Result<Vec<ModelInfo>, String> {
    let capabilities = tauri::async_runtime::spawn_blocking(detect)
        .await
        .map_err(|e| e.to_string())?;
    let (best, why) = ai::recommend(&capabilities);
    let speeds = ai::stats::load(&ai::data_dir(&app)?);
    let info = |m: &Model| ModelInfo {
        id: m.id,
        kind: if m.kind == Kind::Text {
            "text"
        } else {
            "speech"
        },
        name: m.name,
        note: m.note,
        size: m.asset.size,
        installed: ai::installed(&app, m),
        recommended: (m.id == best).then_some(why),
        speed: speeds.get(m.id).copied(),
    };
    Ok(ai::models().map(info).collect())
}

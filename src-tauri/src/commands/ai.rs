use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::services::ai::{self, AiService, Model};
use crate::services::dictation::DictationService;

#[derive(Clone, Serialize)]
struct Progress {
    id: &'static str,
    done: u64,
    total: u64,
}

fn find(id: &str) -> Result<&'static Model, String> {
    ai::find(id).ok_or_else(|| "Unknown model".into())
}

/// Sends `ai-download` events while it runs; returns when the model is ready.
#[tauri::command]
pub async fn download_ai_model(app: AppHandle, id: String) -> Result<(), String> {
    let model = find(&id)?;
    tauri::async_runtime::spawn_blocking(move || {
        let service = app.state::<AiService>();
        let Some(cancel) = service.downloads.start(model.id) else {
            return Err("This model is already downloading".to_string());
        };
        let mut last = Instant::now();
        let result = ai::install(&app, model, &cancel, &mut |done, total| {
            if last.elapsed() > Duration::from_millis(200) {
                last = Instant::now();
                let progress = Progress {
                    id: model.id,
                    done,
                    total,
                };
                let _ = app.emit("ai-download", progress);
            }
        });
        service.downloads.finish(model.id);
        let _ = app.emit("ai-download-end", model.id);
        result?;
        app.state::<DictationService>().refresh(&app)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn cancel_ai_download(app: AppHandle, id: String) {
    app.state::<AiService>().downloads.cancel(&id);
}

#[tauri::command]
pub async fn remove_ai_model(app: AppHandle, id: String) -> Result<(), String> {
    let model = find(&id)?;
    tauri::async_runtime::spawn_blocking(move || {
        let service = app.state::<AiService>();
        service.stop(); // a loaded model's file is locked
        ai::uninstall(&app, model, service.downloads.any())?;
        app.state::<DictationService>().refresh(&app)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn benchmark_ai_model(app: AppHandle, id: String) -> Result<ai::stats::Speed, String> {
    tauri::async_runtime::spawn_blocking(move || ai::bench::run(&app, &id))
        .await
        .map_err(|e| e.to_string())?
}

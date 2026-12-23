use std::fs;
use std::path::PathBuf;
use std::sync::atomic::AtomicBool;
use std::sync::Mutex;

use tauri::{AppHandle, Manager};

use super::catalog::{find, models, Kind, Model, RUNTIME, RUNTIME_BUILD};
use super::download::fetch;
use super::unzip::unzip;

pub fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_local_data_dir().map_err(|e| e.to_string())
}

pub fn model_path(app: &AppHandle, model: &Model) -> Result<PathBuf, String> {
    let folder = match model.kind {
        Kind::Text => "ai/models",
        Kind::Speech => "models",
    };
    Ok(data_dir(app)?.join(folder).join(model.asset.file))
}

pub fn server_exe(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(data_dir(app)?
        .join("ai")
        .join(RUNTIME_BUILD)
        .join("llama-server.exe"))
}

pub fn installed(app: &AppHandle, model: &Model) -> bool {
    model_path(app, model).is_ok_and(|p| p.exists())
}

/// The chosen model if it is installed, otherwise any installed one of that kind.
pub fn active_model(app: &AppHandle, kind: Kind, chosen: &str) -> Option<&'static Model> {
    let ready = |m: &&Model| m.kind == kind && installed(app, m);
    find(chosen).filter(ready).or_else(|| models().find(ready))
}

/// Two first text models downloading at once must not both fetch the runtime.
static RUNTIME_LOCK: Mutex<()> = Mutex::new(());

/// Downloads llama.cpp first if a text model needs it; `progress` counts both.
pub fn install(
    app: &AppHandle,
    model: &Model,
    cancel: &AtomicBool,
    progress: &mut dyn FnMut(u64, u64),
) -> Result<(), String> {
    let need_runtime = model.kind == Kind::Text && !server_exe(app)?.exists();
    let extra = if need_runtime { RUNTIME.size } else { 0 };
    let total = extra + model.asset.size;
    let runtime_lock = RUNTIME_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    if need_runtime && !server_exe(app)?.exists() {
        let dir = data_dir(app)?.join("ai").join(RUNTIME_BUILD);
        let zip = dir.join(RUNTIME.file);
        fetch(&RUNTIME, &zip, cancel, &mut |n| progress(n, total))?;
        unzip(&zip, &dir)?;
        let _ = fs::remove_file(zip);
    }
    drop(runtime_lock);
    fetch(&model.asset, &model_path(app, model)?, cancel, &mut |n| {
        progress(extra + n, total)
    })
}

/// Removes a model, and the runtime too once no text model is left or on its way.
pub fn uninstall(app: &AppHandle, model: &Model, downloading: bool) -> Result<(), String> {
    let others = models().any(|m| m.kind == model.kind && m.id != model.id && installed(app, m));
    if model.kind == Kind::Speech && !others {
        return Err("Dictation needs one speech model. Download another one first.".into());
    }
    let path = model_path(app, model)?;
    if path.exists() {
        fs::remove_file(path).map_err(|e| format!("Couldn't remove the model: {e}"))?;
    }
    if model.kind == Kind::Text && !others && !downloading {
        let _ = fs::remove_dir_all(data_dir(app)?.join("ai"));
    }
    Ok(())
}

use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager};

const MODEL_FILE: &str = "ggml-small-q5_1.bin";
const MODEL_URL: &str =
    "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin";

/// Where the speech model lives, downloading it first if it isn't there yet.
pub fn ensure(app: &AppHandle) -> Result<PathBuf, String> {
    let model = app
        .path()
        .app_local_data_dir()
        .map_err(|e| e.to_string())?
        .join("models")
        .join(MODEL_FILE);
    if !model.exists() {
        download(&model)?;
    }
    Ok(model)
}

/// Downloads the speech model (~190 MB) on first use; only a complete file gets the real name.
fn download(target: &Path) -> Result<(), String> {
    let fail = |e: &dyn std::fmt::Display| format!("Couldn't download the speech model: {e}");
    std::fs::create_dir_all(target.parent().ok_or("Bad model path")?).map_err(|e| fail(&e))?;
    let mut response = reqwest::blocking::get(MODEL_URL)
        .and_then(|r| r.error_for_status())
        .map_err(|e| fail(&e))?;
    let part = target.with_extension("part");
    let mut file = std::fs::File::create(&part).map_err(|e| fail(&e))?;
    std::io::copy(&mut response, &mut file).map_err(|e| fail(&e))?;
    std::fs::rename(&part, target).map_err(|e| fail(&e))
}

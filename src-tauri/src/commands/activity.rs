use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use crate::services::devlog;

use serde_json::Value;

/// The newest session file written by the Claude Code bridge plugin (plugin/scripts/bridge.mjs).
#[tauri::command]
pub fn get_activity() -> Option<Value> {
    let dir = std::env::var_os("CLAUDEFRIEND_DIR")
        .map(PathBuf::from)
        .or_else(|| {
            let config = std::env::var_os("CLAUDE_CONFIG_DIR")
                .map(PathBuf::from)
                .or_else(|| {
                    Some(PathBuf::from(std::env::var_os("USERPROFILE")?).join(".claude"))
                })?;
            Some(config.join("claudefriend").join("sessions"))
        })?;
    fs::read_dir(dir)
        .ok()?
        .flatten()
        .filter_map(|entry| {
            serde_json::from_str::<Value>(&fs::read_to_string(entry.path()).ok()?).ok()
        })
        .max_by(|a, b| {
            let at = |v: &Value| v["updatedAt"].as_f64().unwrap_or(0.0);
            at(a).total_cmp(&at(b))
        })
        .inspect(|state| {
            static LAST: Mutex<String> = Mutex::new(String::new());
            let summary = format!(
                "activity={} ambient={} busy={}",
                state["activity"]["anim"], state["ambient"], state["busy"]
            );
            let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
            if *last != summary {
                devlog::log("plugin", &summary);
                *last = summary;
            }
        })
}

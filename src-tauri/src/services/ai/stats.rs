//! How fast each local model last ran on this computer. Numbers only, never text.

use std::collections::HashMap;
use std::path::Path;

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Speed {
    pub tokens_per_second: f64,
    pub ms: u64,
}

pub fn load(dir: &Path) -> HashMap<String, Speed> {
    let text = std::fs::read_to_string(dir.join("ai-stats.json")).unwrap_or_default();
    serde_json::from_str(&text).unwrap_or_default()
}

pub fn record(dir: &Path, model: &str, speed: Speed) {
    let mut all = load(dir);
    all.insert(model.to_string(), speed);
    if let Ok(text) = serde_json::to_string(&all) {
        let _ = std::fs::write(dir.join("ai-stats.json"), text);
    }
}

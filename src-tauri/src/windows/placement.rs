use std::{fs, path::PathBuf};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Clone, Copy, Default, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Edge {
    #[default]
    Top,
    Bottom,
    Left,
    Right,
}

/// Where the island is stuck. Its own file, so saving settings can't overwrite it.
#[derive(Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct Placement {
    pub edge: Edge,
    /// Center of the island along the edge, 0..1.
    pub along: f64,
    pub monitor: Option<String>,
}

impl Default for Placement {
    fn default() -> Self {
        Self {
            edge: Edge::Top,
            along: 0.5,
            monitor: None,
        }
    }
}

fn path(app: &AppHandle) -> Option<PathBuf> {
    Some(
        app.path()
            .app_config_dir()
            .ok()?
            .join("island-position.json"),
    )
}

pub fn load(app: &AppHandle) -> Placement {
    path(app)
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

pub fn save(app: &AppHandle, placement: &Placement) -> Result<(), String> {
    let path = path(app).ok_or("no config folder")?;
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let text = serde_json::to_string(placement).map_err(|e| e.to_string())?;
    fs::write(path, text).map_err(|e| e.to_string())
}

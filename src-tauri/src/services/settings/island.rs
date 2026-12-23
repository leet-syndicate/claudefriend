use serde::{Deserialize, Serialize};

/// What the island shows and how it behaves; read by the island window each time it opens.
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct IslandSettings {
    pub show_animation: bool,
    pub show_usage: bool,
    /// Collapse by itself this many seconds after opening; 0 = never.
    pub auto_collapse_seconds: u32,
}

impl Default for IslandSettings {
    fn default() -> Self {
        Self {
            show_animation: true,
            show_usage: true,
            auto_collapse_seconds: 0,
        }
    }
}

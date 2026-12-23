use serde::{Deserialize, Serialize};

use super::cloud::CloudSettings;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AiSettings {
    /// Id of the speech model.
    pub speech_model: String,
    /// Developer mode: shorten dictated prompts so they cost an assistant fewer tokens.
    pub compress: bool,
    /// Model for compression; empty means the editing model.
    pub compress_model: String,
    /// Stop listening after this many minutes; 0 (default) never stops.
    pub limit_minutes: u32,
    pub cloud: CloudSettings,
}

impl Default for AiSettings {
    fn default() -> Self {
        Self {
            speech_model: "whisper-small".into(),
            compress: false,
            compress_model: String::new(),
            limit_minutes: 0,
            cloud: CloudSettings::default(),
        }
    }
}

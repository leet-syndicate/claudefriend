use serde::{Deserialize, Serialize};

/// Optional cloud text editing. Off until the user agrees; audio is never sent.
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct CloudSettings {
    pub enabled: bool,
    /// "anthropic", "openai", "openrouter", "groq" or "custom".
    pub provider: String,
    /// Address for "custom", e.g. `https://host/v1`.
    pub url: String,
    pub model: String,
    /// The address the user agreed to send text to. Another address needs agreeing again.
    pub consent_url: String,
    pub edit: bool,
    pub compress: bool,
    /// "save", "balanced" or "full".
    pub token_use: String,
    /// Tokens per month before falling back to this computer; 0 = no limit.
    pub monthly_limit: u64,
}

impl Default for CloudSettings {
    fn default() -> Self {
        Self {
            enabled: false,
            provider: "anthropic".into(),
            url: String::new(),
            model: "claude-opus-5-6".into(),
            consent_url: String::new(),
            edit: true,
            compress: false,
            token_use: "balanced".into(),
            monthly_limit: 0,
        }
    }
}

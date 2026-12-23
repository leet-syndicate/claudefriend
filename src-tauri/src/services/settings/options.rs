use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum OutputLanguage {
    /// Type what was said, in the language it was said.
    #[default]
    Original,
    /// Translate to English (Whisper can only translate into English).
    English,
}

#[derive(Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Compute {
    /// GPU when this build supports it, otherwise CPU.
    #[default]
    Auto,
    Cpu,
    Gpu,
}

impl Compute {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Auto => "auto",
            Self::Cpu => "cpu",
            Self::Gpu => "gpu",
        }
    }
}

#[derive(Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DictationMode {
    /// Press to start listening, press again to stop.
    #[default]
    Toggle,
    /// Listen while the hotkey is held.
    Hold,
}

impl DictationMode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Toggle => "toggle",
            Self::Hold => "hold",
        }
    }
}

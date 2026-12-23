use crate::services::settings::DictationSettings;

/// What the AI does to a transcript before it is typed.
pub struct Rewrite {
    pub natural: bool,
    /// "off", or the writing style "keep", "casual" or "formal".
    pub style: String,
    pub developer: bool,
    pub code: bool,
    pub optimize: bool,
    pub vocabulary: String,
    /// Shorten prompts to save tokens.
    pub compress: bool,
}

impl Rewrite {
    pub fn from(s: &DictationSettings) -> Self {
        Self {
            natural: s.natural_speech,
            style: if s.ai_formatting {
                s.writing_style.clone()
            } else {
                "off".into()
            },
            developer: s.developer_mode,
            code: s.dev_code,
            optimize: s.dev_prompt,
            vocabulary: s.dev_vocabulary.replace(['\n', '\r', '<', '>'], " "),
            compress: s.ai.compress,
        }
    }

    pub fn formatting(&self) -> bool {
        self.style != "off"
    }

    pub fn edits(&self) -> bool {
        self.natural || self.formatting() || (self.developer && (self.code || self.optimize))
    }

    pub fn on(&self) -> bool {
        self.edits() || self.compress
    }
}

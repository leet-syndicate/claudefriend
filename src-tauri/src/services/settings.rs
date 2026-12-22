use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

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

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct DictationSettings {
    pub enabled: bool,
    pub mode: DictationMode,
    /// "auto" or a Whisper language code such as "de".
    pub spoken_language: String,
    pub output: OutputLanguage,
    pub compute: Compute,
    /// Toggle mode: stop listening by itself when you stop speaking (and are not just thinking).
    pub auto_stop: bool,
    /// Primes Whisper with technical terms and `dev_vocabulary`; runs locally.
    pub developer_mode: bool,
    /// Developer mode: Claude writes spoken identifiers, paths, commands and symbols as code.
    pub dev_code: bool,
    /// Developer mode: Claude tidies a dictated AI prompt, keeping every requirement.
    pub dev_prompt: bool,
    /// The user's own terms, one per line or comma separated.
    pub dev_vocabulary: String,
    /// Whole-phrase commands such as "open settings" run instead of being typed.
    pub voice_commands: bool,
    /// Also "open Discord" / "close VS Code"; needs `voice_commands`.
    pub app_commands: bool,
    /// Input device name; `None` means the system default.
    pub microphone: Option<String>,
    /// While listening, hold the microphone exclusively so other apps (voice chat) hear nothing.
    pub exclusive_mic: bool,
    /// e.g. `Ctrl+Shift+D`; the engine validates it and reports if another app owns it.
    pub hotkey: String,
    /// Claude fixes grammar, punctuation and paragraphs before typing; sends the text to Anthropic.
    pub ai_formatting: bool,
    /// Style for `ai_formatting`: "keep", "casual" or "formal".
    pub writing_style: String,
    /// Claude rewrites the transcript into what was meant before it is typed; sends the text to Anthropic.
    pub natural_speech: bool,
    /// Say this word to start listening (toggle-style, stops by itself); empty = off.
    pub buzzword: String,
    /// How long a pause must be before auto-stop ends the recording: "quick", "balanced" or "patient".
    pub auto_stop_speed: String,
    /// How loosely a heard word may match the buzzword: "strict", "normal" or "lenient".
    pub buzzword_match: String,
}

impl Default for DictationSettings {
    fn default() -> Self {
        Self {
            enabled: false,
            mode: DictationMode::default(),
            spoken_language: "auto".into(),
            output: OutputLanguage::default(),
            compute: Compute::default(),
            auto_stop: false,
            developer_mode: false,
            dev_code: false,
            dev_prompt: false,
            dev_vocabulary: String::new(),
            voice_commands: false,
            app_commands: false,
            microphone: None,
            exclusive_mic: false,
            hotkey: "Ctrl+Shift+D".into(),
            ai_formatting: false,
            writing_style: "keep".into(),
            natural_speech: false,
            buzzword: String::new(),
            auto_stop_speed: "balanced".into(),
            buzzword_match: "normal".into(),
        }
    }
}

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

#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub dictation: DictationSettings,
    pub island: IslandSettings,
}

/// Missing or unreadable file falls back to defaults; the next save rewrites it.
pub fn load(path: &Path) -> Settings {
    fs::read_to_string(path)
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

pub fn save(path: &Path, settings: &Settings) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let text = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(path, text).map_err(|e| e.to_string())
}

pub fn path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("settings.json"))
}

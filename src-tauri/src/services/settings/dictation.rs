use serde::{Deserialize, Serialize};

use super::ai::AiSettings;
use super::options::{Compute, DictationMode, OutputLanguage};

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
    /// Developer mode: the AI writes dictated identifiers, paths, commands and symbols as code.
    pub dev_code: bool,
    /// Developer mode: the AI tidies a dictated AI prompt, keeping every requirement.
    pub dev_prompt: bool,
    /// The AI fixes grammar, punctuation and paragraphs; runs on this computer.
    pub ai_formatting: bool,
    /// Style for `ai_formatting`: "keep", "casual" or "formal".
    pub writing_style: String,
    /// The AI rewrites the transcript into what was meant; runs on this computer.
    pub natural_speech: bool,
    /// Id of the chosen downloaded model; any installed one is used if it isn't there.
    pub ai_model: String,
    /// Model choices, compression, the time limit and the optional cloud.
    pub ai: AiSettings,
    /// The user's own terms, one per line or comma separated.
    pub dev_vocabulary: String,
    /// Whole-phrase commands such as "open settings" run instead of being typed.
    pub voice_commands: bool,
    /// Also "open Discord" / "close VS Code"; needs `voice_commands`.
    pub app_commands: bool,
    /// The local AI decides whether "open <name>" is an app or a website; needs `app_commands`.
    pub advanced_commands: bool,
    /// "pause Spotify", "play song …" and the like; needs `voice_commands`.
    pub spotify_commands: bool,
    /// From the user's own app on developer.spotify.com; not a secret.
    pub spotify_client_id: String,
    /// Input device name; `None` means the system default.
    pub microphone: Option<String>,
    /// While listening, hold the microphone exclusively so other apps (voice chat) hear nothing.
    pub exclusive_mic: bool,
    /// e.g. `Ctrl+Shift+D`; the engine validates it and reports if another app owns it.
    pub hotkey: String,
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
            ai_formatting: false,
            writing_style: "keep".into(),
            natural_speech: false,
            ai_model: "medium".into(),
            ai: AiSettings::default(),
            dev_vocabulary: String::new(),
            voice_commands: false,
            app_commands: false,
            advanced_commands: false,
            spotify_commands: false,
            spotify_client_id: String::new(),
            microphone: None,
            exclusive_mic: false,
            hotkey: "Ctrl+Shift+D".into(),
            buzzword: String::new(),
            auto_stop_speed: "balanced".into(),
            buzzword_match: "normal".into(),
        }
    }
}

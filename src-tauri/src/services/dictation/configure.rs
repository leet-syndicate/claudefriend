use std::time::Duration;

use super::engine::Engine;
use super::sanitize::{pick, safe_hotkey, safe_language, vocabulary_line};
use crate::services::ai::Rewrite;
use crate::services::settings::{DictationSettings, OutputLanguage};

impl Engine {
    /// Registers the hotkey; fails with the engine's reason if another app owns it.
    pub fn enable(&mut self, settings: &DictationSettings, ai_ready: bool) -> Result<(), String> {
        let microphone = settings.microphone.as_deref().unwrap_or("");
        self.send(&format!("mic\t{microphone}"))?;
        self.send(&format!("exclusive\t{}", u8::from(settings.exclusive_mic)))?;
        self.send(&format!("mode\t{}", settings.mode.as_str()))?;
        self.send(&format!(
            "language\t{}",
            safe_language(&settings.spoken_language)
        ))?;
        let translate = settings.output == OutputLanguage::English;
        self.send(&format!("translate\t{}", u8::from(translate)))?;
        self.send(&format!("compute\t{}", settings.compute.as_str()))?;
        self.send(&format!("commands\t{}", u8::from(settings.voice_commands)))?;
        self.send(&format!("appcommands\t{}", u8::from(settings.app_commands)))?;
        self.send(&format!("spotify\t{}", u8::from(settings.spotify_commands)))?;
        let ai = Rewrite::from(settings).on() && ai_ready;
        self.send(&format!("rewrite\t{}", u8::from(ai)))?;
        let developer = settings.developer_mode;
        self.send(&format!("limit\t{}", settings.ai.limit_minutes))?;
        self.send(&format!("developer\t{}", u8::from(developer)))?;
        self.send(&format!(
            "vocabulary\t{}",
            vocabulary_line(&settings.dev_vocabulary)
        ))?;
        self.send(&format!("autostop\t{}", u8::from(settings.auto_stop)))?;
        let buzzword: String = settings
            .buzzword
            .chars()
            .filter(|c| !c.is_control())
            .collect();
        self.send(&format!("buzzword\t{}", buzzword.trim()))?;
        self.send(&format!(
            "autostopspeed\t{}",
            pick(&settings.auto_stop_speed, &["quick", "balanced", "patient"])
        ))?;
        self.send(&format!(
            "buzzwordmatch\t{}",
            pick(&settings.buzzword_match, &["strict", "normal", "lenient"])
        ))?;
        self.send(&format!("hotkey\t{}", safe_hotkey(&settings.hotkey)))?;
        self.send("enable")?;
        let ack = self
            .acks
            .recv_timeout(Duration::from_secs(30))
            .map_err(|_| "Dictation engine didn't respond".to_string())?;
        match ack.split('\t').collect::<Vec<_>>().as_slice() {
            ["ack", "enable", "ok"] => Ok(()),
            ["ack", "enable", "error", message] => Err((*message).to_string()),
            _ => Err("Unexpected reply from dictation engine".into()),
        }
    }
}

//! Loads models ahead of the first dictation, and unloads the ones nothing needs.

use tauri::AppHandle;

use super::rewrite::Rewrite;
use super::route::{self, Task};
use super::{chat, prompt, store, AiService};
use crate::services::settings::DictationSettings;

impl AiService {
    pub fn sync(&self, app: &AppHandle, s: &DictationSettings) {
        let rules = Rewrite::from(s);
        let mut wanted = Vec::new();
        for (task, needed) in [
            (Task::Edit, rules.edits()),
            (Task::Compress, rules.compress),
        ] {
            let cloud = route::cloud_target(app, s, task).is_some();
            // Advanced commands ask the local editing model, so keep it loaded for them.
            let commands =
                task == Task::Edit && s.voice_commands && s.app_commands && s.advanced_commands;
            if let Some(model) = route::local_model(app, s, task)
                .filter(|_| s.enabled && (needed && !cloud || commands))
            {
                wanted.push(model);
            }
        }
        let paths: Vec<_> = wanted
            .iter()
            .filter_map(|m| store::model_path(app, m).ok())
            .collect();
        self.keep_only(&paths);
        for model in wanted {
            if let Ok(target) = self.local(app, model, s.compute.as_str() == "cpu") {
                warm_up(target, prompt::system(&rules));
            }
        }
    }
}

/// The first request pays for loading the model onto the GPU (about 5 s): pay it now.
fn warm_up(target: super::target::Target, system: String) {
    std::thread::spawn(move || {
        let _ = chat::complete(&target, &system, "<transcript>hello</transcript>");
    });
}

//! Where a step runs: the cloud if it is allowed for it, with this computer as the fallback.

use tauri::AppHandle;

use super::cloud::{self, key, usage};
use super::store::{active_model, data_dir};
use super::target::{Api, Target};
use super::Kind;
use crate::services::settings::DictationSettings;

/// "Save tokens" keeps shorter texts than this on the computer when it can.
const SAVE_BELOW_WORDS: usize = 40;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Task {
    Edit,
    Compress,
}

/// The local model for a task, if one is installed.
pub fn local_model(
    app: &AppHandle,
    s: &DictationSettings,
    task: Task,
) -> Option<&'static super::Model> {
    let own = task == Task::Compress && !s.ai.compress_model.is_empty();
    let chosen = if own {
        &s.ai.compress_model
    } else {
        &s.ai_model
    };
    active_model(app, Kind::Text, chosen)
}

pub fn cloud_target(app: &AppHandle, s: &DictationSettings, task: Task) -> Option<Target> {
    let c = &s.ai.cloud;
    let url = cloud::allowed_url(c)?;
    let wanted = if task == Task::Edit {
        c.edit
    } else {
        c.compress
    };
    let key = key::read(&url).or_else(|| cloud::is_local(&url).then(String::new))?;
    let used = data_dir(app).map(|d| usage::used(&d)).unwrap_or(0);
    let over = c.monthly_limit > 0 && used >= c.monthly_limit;
    let api = if c.provider == "anthropic" {
        Api::Anthropic
    } else {
        Api::OpenAi
    };
    (wanted && !over).then(|| Target {
        api,
        url,
        key,
        model: c.model.clone(),
        max_tokens: if c.token_use == "full" { 16_000 } else { 4_000 },
        effort: if c.token_use == "full" {
            "medium"
        } else {
            "low"
        },
    })
}

/// Whether "save tokens" should keep this text on the computer.
pub fn prefer_local(s: &DictationSettings, words: usize, has_local: bool) -> bool {
    s.ai.cloud.token_use == "save" && words < SAVE_BELOW_WORDS && has_local
}

/// Whether there is anything that could run an AI step.
pub fn available(app: &AppHandle, s: &DictationSettings) -> bool {
    local_model(app, s, Task::Edit).is_some()
        || cloud_target(app, s, Task::Edit).is_some()
        || (s.ai.compress && cloud_target(app, s, Task::Compress).is_some())
}

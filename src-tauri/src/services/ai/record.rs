//! Which targets a step may use, and what is counted afterwards (numbers, never text).

use tauri::{AppHandle, Manager};

use super::cloud::usage;
use super::route::{self, Task};
use super::stats::{self, Speed};
use super::target::{Api, Reply, Target};
use super::{store, AiService};
use crate::services::settings::DictationSettings;

/// In order of preference: the cloud if allowed, then this computer.
pub fn targets(app: &AppHandle, s: &DictationSettings, task: Task, words: usize) -> Vec<Target> {
    let local = route::local_model(app, s, task);
    let cloud = (!route::prefer_local(s, words, local.is_some()))
        .then(|| route::cloud_target(app, s, task))
        .flatten();
    let cpu = s.compute.as_str() == "cpu";
    let local = local.and_then(|m| app.state::<AiService>().local(app, m, cpu).ok());
    cloud.into_iter().chain(local).collect()
}

pub fn record(app: &AppHandle, target: &Target, reply: &Reply) {
    let Ok(dir) = store::data_dir(app) else {
        return;
    };
    if target.api != Api::Local {
        usage::add(&dir, reply.tokens_in + reply.tokens_out);
    } else if let Some(tokens_per_second) = reply.tokens_per_second {
        let speed = Speed {
            tokens_per_second,
            ms: reply.ms,
        };
        stats::record(&dir, &target.model, speed);
    }
}

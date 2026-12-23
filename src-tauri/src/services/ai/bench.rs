//! Runs a fixed sentence through a local model, so speed and quality can be compared.

use tauri::{AppHandle, Manager};

use super::stats::Speed;
use super::{chat, find, prompt, AiService, Rewrite};
use crate::services::settings::DictationSettings;

const SAMPLE: &str = "um so I think we should uh we should meet on Tuesday, no wait, on Wednesday at three, and can you also remind everyone to bring the the signed contracts";

pub fn run(app: &AppHandle, id: &str) -> Result<Speed, String> {
    let model = find(id).ok_or("Unknown model")?;
    let rules = Rewrite {
        natural: true,
        ..Rewrite::from(&DictationSettings::default())
    };
    let service = app.state::<AiService>();
    let target = service.local(app, model, false)?;
    let (system, user) = (prompt::system(&rules), prompt::user(&rules, SAMPLE));
    // The first request includes loading the model; measure the second.
    chat::complete(&target, &system, &user)?;
    let reply = chat::complete(&target, &system, &user)?;
    let speed = Speed {
        tokens_per_second: reply.tokens_per_second.unwrap_or(0.0),
        ms: reply.ms,
    };
    super::stats::record(&super::data_dir(app)?, id, speed);
    Ok(speed)
}

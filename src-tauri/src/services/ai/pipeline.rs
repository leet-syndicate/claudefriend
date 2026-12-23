//! Edits a transcript, then compresses it, each in pieces a model can handle.

use tauri::AppHandle;

use super::record::{record, targets};
use super::rewrite::Rewrite;
use super::route::Task;
use super::{accept, chat, chunk, prompt, AiService};
use crate::services::devlog;
use crate::services::settings::DictationSettings;

/// Shorter than this there is nothing worth compressing.
const COMPRESS_FROM_WORDS: usize = 25;

impl AiService {
    /// The text to type: rewritten, or unchanged when there is nothing to do.
    pub fn rewrite(app: &AppHandle, s: &DictationSettings, raw: &str) -> Result<String, String> {
        let rules = Rewrite::from(s);
        // A dictated command is short ("git status"), so code conversion starts at two words.
        let min_words = if rules.developer && rules.code { 2 } else { 4 };
        if !rules.on() || !accept::worth_cleaning(raw, min_words) {
            return Ok(raw.to_string());
        }
        let mut text = raw.to_string();
        if rules.edits() {
            text = step(app, s, Task::Edit, &rules, &text)?;
        }
        if rules.compress && accept::worth_cleaning(&text, COMPRESS_FROM_WORDS) {
            match step(app, s, Task::Compress, &rules, &text) {
                Ok(shorter) if shorter.len() < text.len() => text = shorter,
                Ok(_) => {}
                Err(e) => devlog::log("ai", format!("compression skipped: {e}")),
            }
        }
        Ok(text)
    }
}

/// A piece no target can handle stays as it was; an error only if every piece failed.
fn step(
    app: &AppHandle,
    s: &DictationSettings,
    task: Task,
    rules: &Rewrite,
    text: &str,
) -> Result<String, String> {
    let system = match task {
        Task::Edit => prompt::system(rules),
        Task::Compress => prompt::compress(),
    };
    let formatting = task == Task::Edit && rules.formatting();
    let targets = targets(app, s, task, text.split_whitespace().count());
    let mut last_error = "No AI model is available".to_string();
    let (mut done, mut failures) = (0, 0);
    let pieces: Vec<String> = chunk::split(text)
        .into_iter()
        .map(|piece| {
            // Two pieces in a row that nothing could handle: don't make the user wait for the rest.
            for target in targets.iter().filter(|_| failures < 2) {
                let user = prompt::user(rules, &piece);
                let reply = chat::complete(target, &system, &user).and_then(|reply| {
                    record(app, target, &reply);
                    accept::accept(&piece, &reply.text, formatting)
                        .ok_or_else(|| "The AI reply didn't fit".into())
                });
                match reply {
                    Ok(edited) => {
                        (done, failures) = (done + 1, 0);
                        return edited;
                    }
                    Err(e) => last_error = e,
                }
            }
            failures += 1;
            devlog::log("ai", format!("piece kept as spoken: {last_error}"));
            piece
        })
        .collect();
    if done == 0 {
        return Err(last_error);
    }
    Ok(pieces.join(if formatting { "\n\n" } else { " " }))
}

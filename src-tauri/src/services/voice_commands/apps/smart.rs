//! Advanced commands: decides whether "open <name>" means an installed app or a website.

use std::process::Command;

use tauri::{AppHandle, Manager};

use super::known;
use super::open::{candidates, launch};
use crate::services::ai::AiService;
use crate::services::settings::DictationSettings;

const SYSTEM: &str = "You route a spoken \"open <name>\" command on a Windows PC. The name may be \
misheard. If the user means one of the listed installed apps, reply `app: <exact listed name>`. \
Otherwise it is a website: reply `web: <its official domain>`, for example `web: github.com`. \
Reply with that one line only.";

#[derive(Debug, PartialEq)]
enum Choice {
    App(usize),
    Web(String),
}

/// The model's reply is untrusted: only a listed app or a bare domain gets through.
fn decide(reply: &str, apps: &[&str]) -> Option<Choice> {
    let line = reply
        .trim()
        .lines()
        .next()?
        .trim()
        .trim_matches('`')
        .to_lowercase();
    let (kind, value) = line.split_once(':')?;
    let value = value.trim();
    let domain = value.contains('.')
        && value.split('.').all(|part| !part.is_empty())
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.');
    match kind.trim() {
        "app" => apps.iter().position(|a| *a == value).map(Choice::App),
        "web" if domain => Some(Choice::Web(value.into())),
        _ => None,
    }
}

/// Small models invent an app unless told outright that none is installed.
fn question(name: &str, apps: &[&str]) -> String {
    if apps.is_empty() {
        format!("Name: {name}\nNo installed app matches, so this is a website. Reply `web:`.")
    } else {
        format!("Name: {name}\nInstalled apps: {}", apps.join(", "))
    }
}

fn browse(domain: &str) -> Result<(), String> {
    // Not explorer.exe: it mishandles some URLs.
    Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", &format!("https://{domain}")])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

pub(super) fn open(app: &AppHandle, s: &DictationSettings, name: &str) -> Result<(), String> {
    let found = candidates(name);
    let squash = |text: &str| text.replace(' ', "");
    // An app called exactly that needs no thinking.
    if let Some((_, path)) = found.iter().find(|(stem, _)| squash(stem) == squash(name)) {
        return launch(path);
    }
    if let Some(domain) = known::site(name).filter(|_| s.developer_mode) {
        return browse(domain);
    }
    let apps: Vec<&str> = found
        .iter()
        .take(8)
        .map(|(stem, _)| stem.as_str())
        .collect();
    let mut user = question(name, &apps);
    if s.developer_mode {
        user.push_str("\nThe user is a software developer: prefer developer tools.");
    }
    let reply = app.state::<AiService>().ask_local(app, s, SYSTEM, &user);
    match reply.as_deref().ok().and_then(|r| decide(r, &apps)) {
        Some(Choice::App(index)) => launch(&found[index].1),
        Some(Choice::Web(domain)) => browse(&domain),
        // No model or a useless reply: behave like plain app commands.
        None => match found.first() {
            Some((_, path)) => launch(path),
            None => Err(reply
                .err()
                .unwrap_or(format!("couldn't tell what {name} is"))),
        },
    }
}

#[cfg(test)]
#[path = "smart_test.rs"]
mod tests;

use serde::Serialize;

use super::dictation::command;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Microphone {
    pub name: String,
}

/// Asks the dictation engine for its input devices; nothing is opened or recorded.
pub fn list_input_devices() -> Vec<Microphone> {
    let Ok(mut cmd) = command() else {
        return Vec::new();
    };
    let Ok(output) = cmd.output() else {
        return Vec::new();
    };
    String::from_utf8_lossy(&output.stdout)
        .lines()
        .filter_map(|line| line.strip_prefix("device\t"))
        .map(|name| Microphone {
            name: name.to_string(),
        })
        .collect()
}

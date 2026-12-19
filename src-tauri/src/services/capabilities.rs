use serde::Serialize;

use super::dictation::command;

#[derive(Serialize)]
pub struct Capabilities {
    /// Name of the GPU the engine would use, or `None` if this build is CPU-only.
    pub gpu: Option<String>,
}

pub fn detect() -> Capabilities {
    let gpu = command()
        .ok()
        .and_then(|mut cmd| cmd.arg("--capabilities").output().ok())
        .and_then(|output| {
            String::from_utf8_lossy(&output.stdout)
                .lines()
                .find_map(|line| line.strip_prefix("gpu\t").map(str::to_string))
        });
    Capabilities { gpu }
}

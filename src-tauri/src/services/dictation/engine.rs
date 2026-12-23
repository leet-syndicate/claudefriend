use std::io::{BufRead, BufReader, Write};
use std::process::{Child, ChildStdin};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::sync::Arc;
use std::thread;

use tauri::AppHandle;

use super::relay::relay_output;
use super::{command, model};
use crate::services::devlog;

/// Unanswered pings before the engine counts as hung (times the supervisor interval: 60 s).
const MAX_MISSED_PINGS: u32 = 12;

pub struct Engine {
    child: Child,
    stdin: ChildStdin,
    pub(super) acks: Receiver<String>,
    /// Pings sent since the last pong. A count, not a clock, so sleeping the PC kills nothing.
    missed: Arc<AtomicU32>,
}

impl Engine {
    pub fn spawn(app: &AppHandle) -> Result<Self, String> {
        let model = model::ensure(app)?;

        let mut child = command()?
            .spawn()
            .map_err(|e| format!("Couldn't start dictation: {e}"))?;
        devlog::log("engine", format!("spawned pid {}", child.id()));
        if let Some(stderr) = child.stderr.take() {
            // Always drained (a full pipe would block the engine); printed only when debugging.
            thread::spawn(move || {
                for line in BufReader::new(stderr).lines().map_while(Result::ok) {
                    if !line.contains("auto-stop: level") {
                        devlog::log("engine", line);
                    }
                }
            });
        }
        let stdin = child.stdin.take().ok_or("Dictation engine has no input")?;
        let stdout = child
            .stdout
            .take()
            .ok_or("Dictation engine has no output")?;
        let (acks_tx, acks) = mpsc::channel();
        let app = app.clone();
        let missed = Arc::new(AtomicU32::new(0));
        let pongs = missed.clone();
        thread::spawn(move || relay_output(stdout, &app, &acks_tx, &pongs));

        let mut engine = Engine {
            child,
            stdin,
            acks,
            missed,
        };
        engine.send(&format!("model\t{}", model.display()))?;
        Ok(engine)
    }

    pub(super) fn send(&mut self, line: &str) -> Result<(), String> {
        writeln!(self.stdin, "{line}")
            .and_then(|()| self.stdin.flush())
            .map_err(|_| "Dictation engine stopped".to_string())
    }

    /// Running and still answering. Each call also sends the next ping.
    pub fn is_healthy(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(None))
            && self.missed.fetch_add(1, Ordering::Relaxed) < MAX_MISSED_PINGS
            && self.send("ping").is_ok()
    }

    pub fn shutdown(mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

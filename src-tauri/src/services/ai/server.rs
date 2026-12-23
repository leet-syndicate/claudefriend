use std::hash::{BuildHasher, RandomState};
use std::net::TcpListener;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};

use super::job::tie_to_app;

/// A running llama-server, reachable only from this computer and only with its key.
pub struct Server {
    child: Child,
    model: PathBuf,
    cpu: bool,
    pub url: String,
    pub key: String,
}

impl Server {
    pub fn start(exe: &Path, model: &Path, cpu: bool) -> Result<Self, String> {
        let fail = |e: &dyn std::fmt::Display| format!("Couldn't start the AI model: {e}");
        let port = TcpListener::bind("127.0.0.1:0")
            .and_then(|l| l.local_addr())
            .map_err(|e| fail(&e))?
            .port();
        // Without a key any web page could talk to a local server.
        let key = format!(
            "{:016x}{:016x}",
            RandomState::new().hash_one(port),
            RandomState::new().hash_one(model)
        );
        let mut command = Command::new(exe);
        command
            .arg("-m")
            .arg(model)
            .args(["--host", "127.0.0.1", "--port", &port.to_string()])
            .args([
                "--api-key",
                &key,
                "--ctx-size",
                "4096",
                "--reasoning",
                "off",
            ])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        // Same driver bug as in the speech engine: cooperative-matrix kernels produce garbage on
        // an AMD RX 9070 XT (seen with llama.cpp b13649).
        if std::env::var_os("GGML_VK_DISABLE_COOPMAT").is_none() {
            command.env("GGML_VK_DISABLE_COOPMAT", "1");
        }
        if cpu {
            command.args(["--device", "none"]);
        }
        #[cfg(windows)]
        std::os::windows::process::CommandExt::creation_flags(&mut command, 0x0800_0000);
        let child = command.spawn().map_err(|e| fail(&e))?;
        tie_to_app(&child);
        Ok(Self {
            child,
            model: model.to_path_buf(),
            cpu,
            url: format!("http://127.0.0.1:{port}"),
            key,
        })
    }

    pub fn has(&self, model: &Path) -> bool {
        self.model == model
    }

    pub fn serves(&mut self, model: &Path, cpu: bool) -> bool {
        self.model == model && self.cpu == cpu && matches!(self.child.try_wait(), Ok(None))
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

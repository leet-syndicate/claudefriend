use std::path::PathBuf;
use std::process::{Command, Stdio};

const ENGINE_EXE: &str = "claudefriend-dictation.exe";

/// The installer puts the engine in `engine/` beside the app; a dev build uses native/b/Release.
fn engine_path() -> PathBuf {
    let installed = std::env::current_exe()
        .ok()
        .and_then(|exe| Some(exe.parent()?.join("engine").join(ENGINE_EXE)));
    match installed {
        Some(path) if path.exists() => path,
        _ => PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../native/b/Release")
            .join(ENGINE_EXE),
    }
}

/// The engine command with its pipes set up and no console window.
pub fn command() -> Result<Command, String> {
    let exe = engine_path();
    if !exe.exists() {
        return Err("Dictation engine isn't built - reinstall ClaudeFriend".into());
    }
    let mut cmd = Command::new(exe);
    cmd.stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    Ok(cmd)
}

//! The one-time local page Spotify sends the browser back to.

use std::io::{BufRead, BufReader, Write};
use std::net::TcpListener;
use std::time::{Duration, Instant};

use reqwest::Url;

/// Listens first, then runs `start` (opens the browser), and returns the login code.
pub(super) fn wait(
    state: &str,
    start: impl FnOnce() -> Result<(), String>,
) -> Result<String, String> {
    let fail = |e: std::io::Error| format!("Couldn't wait for Spotify: {e}");
    let listener = TcpListener::bind("127.0.0.1:8888").map_err(fail)?;
    listener.set_nonblocking(true).map_err(fail)?;
    start()?;
    let deadline = Instant::now() + Duration::from_secs(180);
    while Instant::now() < deadline {
        let Ok((mut stream, _)) = listener.accept() else {
            std::thread::sleep(Duration::from_millis(200));
            continue;
        };
        stream.set_nonblocking(false).map_err(fail)?;
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .map_err(fail)?;
        let mut line = String::new();
        if BufReader::new(&stream).read_line(&mut line).is_err() {
            continue;
        }
        let path = line.split_whitespace().nth(1).unwrap_or("");
        let Ok(url) = Url::parse(&format!("http://127.0.0.1{path}")) else {
            continue;
        };
        let value = |name: &str| url.query_pairs().find(|(k, _)| k == name).map(|(_, v)| v);
        // Anything without our state (favicon, another page's request) is ignored.
        if value("state").as_deref() != Some(state) {
            continue;
        }
        let _ = stream.write_all(
            b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\n\
              Done. You can close this tab.",
        );
        return value("code")
            .map(|code| code.into_owned())
            .ok_or("Spotify access was not allowed".into());
    }
    Err("Spotify didn't answer in time".into())
}

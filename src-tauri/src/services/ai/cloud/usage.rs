//! Cloud tokens used this month. Numbers only.

use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

#[derive(Default, Serialize, Deserialize)]
struct Usage {
    month: String,
    tokens: u64,
}

/// "2026-12" for seconds since 1970 (UTC).
fn month_of(secs: u64) -> String {
    // Days to civil date, after Howard Hinnant's algorithm.
    let z = secs / 86_400 + 719_468;
    let doe = z % 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + z / 146_097 * 400 + u64::from(month <= 2);
    format!("{year}-{month:02}")
}

fn now() -> String {
    month_of(
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_or(0, |d| d.as_secs()),
    )
}

fn load(dir: &Path) -> Usage {
    let text = std::fs::read_to_string(dir.join("cloud-usage.json")).unwrap_or_default();
    let usage: Usage = serde_json::from_str(&text).unwrap_or_default();
    if usage.month == now() {
        usage
    } else {
        Usage {
            month: now(),
            tokens: 0,
        }
    }
}

pub fn used(dir: &Path) -> u64 {
    load(dir).tokens
}

pub fn add(dir: &Path, tokens: u64) {
    let mut usage = load(dir);
    usage.tokens += tokens;
    if let Ok(text) = serde_json::to_string(&usage) {
        let _ = std::fs::write(dir.join("cloud-usage.json"), text);
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn knows_the_month() {
        assert_eq!(super::month_of(0), "1970-01");
        assert_eq!(super::month_of(1_798_020_363), "2026-12");
        assert_eq!(super::month_of(1_709_164_800), "2024-02");
    }
}

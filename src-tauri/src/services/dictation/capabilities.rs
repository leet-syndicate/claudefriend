use serde::Serialize;

use super::command;

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Capabilities {
    /// Name of the graphics card the engine would use, or `None` to run on the processor.
    pub gpu: Option<String>,
    /// Dedicated graphics memory; 0 without a card.
    pub vram_mb: u64,
    pub ram_mb: u64,
}

pub fn detect() -> Capabilities {
    let output = command()
        .ok()
        .and_then(|mut cmd| cmd.arg("--capabilities").output().ok())
        .map(|output| String::from_utf8_lossy(&output.stdout).into_owned())
        .unwrap_or_default();
    parse(&output)
}

fn parse(output: &str) -> Capabilities {
    let value = |key: &str| output.lines().find_map(|line| line.strip_prefix(key));
    let number = |key: &str| value(key).and_then(|v| v.trim().parse().ok()).unwrap_or(0);
    Capabilities {
        gpu: value("gpu\t").map(str::to_string),
        vram_mb: number("vram\t"),
        ram_mb: number("ram\t"),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_the_engines_report() {
        let c = super::parse("gpu\tRX 9070\nvram\t16304\nram\t64630\n");
        assert_eq!(
            (c.gpu.as_deref(), c.vram_mb, c.ram_mb),
            (Some("RX 9070"), 16304, 64630)
        );
        assert!(super::parse("ram\t8000\n").gpu.is_none());
    }
}

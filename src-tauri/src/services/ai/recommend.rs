use crate::services::dictation::Capabilities;

/// Which model to suggest for this computer, and why.
pub fn recommend(c: &Capabilities) -> (&'static str, &'static str) {
    // Memory is reported a little under the advertised size, hence 7.5, 3.5 and 15 GB.
    if c.gpu.is_some() && c.vram_mb >= 7_500 {
        ("large", "your graphics card has room to run it quickly")
    } else if c.gpu.is_some() && c.vram_mb >= 3_500 {
        ("medium", "quick on your graphics card")
    } else if c.ram_mb >= 15_000 {
        (
            "medium",
            "you have plenty of memory; expect a few seconds on the processor",
        )
    } else {
        (
            "small",
            "the lightest one, to keep this computer responsive",
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_the_hardware() {
        let pick = |gpu: bool, vram_mb, ram_mb| {
            let gpu = gpu.then(|| "card".to_string());
            recommend(&Capabilities {
                gpu,
                vram_mb,
                ram_mb,
            })
            .0
        };
        assert_eq!(pick(true, 16_304, 64_000), "large");
        assert_eq!(pick(true, 4_096, 8_000), "medium");
        assert_eq!(pick(false, 0, 32_000), "medium");
        assert_eq!(pick(false, 0, 8_000), "small");
        assert_eq!(pick(true, 2_048, 8_000), "small");
    }
}

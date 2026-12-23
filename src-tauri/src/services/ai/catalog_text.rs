use super::catalog::{Asset, Kind, Model};

/// Text models in GGUF form, all Apache-2.0.
pub const TEXT: &[Model] = &[
    Model {
        id: "small",
        kind: Kind::Text,
        name: "Qwen 3.5 Small (0.8B)",
        note: "Fastest and lightest. Fine for filler words; misses more.",
        asset: Asset {
            file: "Qwen3.5-0.8B-Q4_K_M.gguf",
            url: "https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/6ab461498e2023f6e3c1baea90a8f0fe38ab64d0/Qwen3.5-0.8B-Q4_K_M.gguf",
            size: 532_517_120,
            sha256: "bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517",
        },
    },
    Model {
        id: "medium",
        kind: Kind::Text,
        name: "Qwen 3.5 Medium (2B)",
        note: "Good balance of speed and quality for most computers.",
        asset: Asset {
            file: "Qwen3.5-2B-Q4_K_M.gguf",
            url: "https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q4_K_M.gguf",
            size: 1_280_835_840,
            sha256: "aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223",
        },
    },
    Model {
        id: "large",
        kind: Kind::Text,
        name: "Qwen 3.5 Large (4B)",
        note: "Strong results. Wants a graphics card, or patience.",
        asset: Asset {
            file: "Qwen3.5-4B-Q4_K_M.gguf",
            url: "https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf",
            size: 2_740_937_888,
            sha256: "00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4",
        },
    },
    Model {
        id: "xlarge",
        kind: Kind::Text,
        name: "Qwen 3.5 Extra Large (9B)",
        note: "The biggest. For graphics cards with 10 GB or more.",
        asset: Asset {
            file: "Qwen3.5-9B-Q4_K_M.gguf",
            url: "https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q4_K_M.gguf",
            size: 5_680_522_464,
            sha256: "03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8",
        },
    },
    Model {
        id: "gemma",
        kind: Kind::Text,
        name: "Gemma 4 (E2B)",
        note: "A second opinion from Google, about the size of Qwen Large.",
        asset: Asset {
            file: "gemma-4-E2B-it-Q4_K_M.gguf",
            url: "https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/0314792d7f1f7e229411f620751375812bb9faf2/gemma-4-E2B-it-Q4_K_M.gguf",
            size: 3_106_738_272,
            sha256: "740185b21d22ceb83a11c3aa62ad5842ef32c70f6096d756bbee85a1e4ec34b8",
        },
    },
];

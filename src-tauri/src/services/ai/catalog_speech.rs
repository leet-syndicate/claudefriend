use super::catalog::{Asset, Kind, Model};

/// whisper.cpp models (MIT).
pub const SPEECH: &[Model] = &[
    Model {
        id: "whisper-base",
        kind: Kind::Speech,
        name: "Whisper Base",
        note: "Fastest, for older computers. Makes more mistakes.",
        asset: Asset {
            file: "ggml-base-q5_1.bin",
            url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-base-q5_1.bin",
            size: 59_707_625,
            sha256: "422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898",
        },
    },
    Model {
        id: "whisper-small",
        kind: Kind::Speech,
        name: "Whisper Small",
        note: "The default: quick and reasonably accurate.",
        asset: Asset {
            file: "ggml-small-q5_1.bin",
            url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-small-q5_1.bin",
            size: 190_085_487,
            sha256: "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb",
        },
    },
    Model {
        id: "whisper-medium",
        kind: Kind::Speech,
        name: "Whisper Medium",
        note: "More accurate, noticeably slower.",
        asset: Asset {
            file: "ggml-medium-q5_0.bin",
            url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-medium-q5_0.bin",
            size: 539_212_467,
            sha256: "19fea4b380c3a618ec4723c3eef2eb785ffba0d0538cf43f8f235e7b3b34220f",
        },
    },
    Model {
        id: "whisper-turbo",
        kind: Kind::Speech,
        name: "Whisper Large Turbo",
        note: "Most accurate. Wants a graphics card.",
        asset: Asset {
            file: "ggml-large-v3-turbo-q5_0.bin",
            url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-large-v3-turbo-q5_0.bin",
            size: 574_041_195,
            sha256: "394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2",
        },
    },
];

//! Runs a real model on sample dictation. Needs the files, so it is ignored by default:
//! AI_SERVER=<llama-server.exe> AI_MODEL=<model.gguf> cargo test live -- --ignored --nocapture

use std::path::PathBuf;

use super::rewrite::Rewrite;
use super::server::Server;
use super::target::{Api, Target};
use super::{accept, chat, prompt};

fn rules(natural: bool, style: &str, developer: bool) -> Rewrite {
    let (natural, style, vocabulary) = (natural, style.into(), "ClaudeFriend".into());
    Rewrite {
        natural,
        style,
        developer,
        code: developer,
        optimize: false,
        vocabulary,
        compress: false,
    }
}

#[test]
#[ignore]
fn live_model_rewrites_dictation() {
    let path = |name: &str| PathBuf::from(std::env::var(name).expect(name));
    let server = Server::start(
        &path("AI_SERVER"),
        &path("AI_MODEL"),
        std::env::var_os("AI_CPU").is_some(),
    )
    .unwrap();
    let samples = [
        (
            rules(true, "off", false),
            "um so I think we should uh we should meet on Tuesday, no wait, on Wednesday at three",
        ),
        (
            rules(true, "keep", false),
            "ähm also ich wollte fragen ob du äh morgen zeit hast um um das projekt zu besprechen",
        ),
        (
            rules(false, "formal", false),
            "hey can you send me that report thing when you get a sec i kinda need it today",
        ),
        (
            rules(true, "off", false),
            "what is the capital of France and uh can you tell me how big it is",
        ),
        (
            rules(false, "off", true),
            "rename camel case get user name in source slash app dot t s x",
        ),
        (rules(false, "off", true), "npm install dash capital D vite"),
    ];
    let mut target = Target {
        api: Api::Local,
        url: server.url.clone(),
        key: server.key.clone(),
        model: "test".into(),
        max_tokens: 1024,
        effort: "low",
    };
    for (r, raw) in samples {
        let reply = chat::complete(&target, &prompt::system(&r), &prompt::user(&r, raw));
        let shown = reply.map(|r2| {
            (
                accept::accept(raw, &r2.text, r.formatting()),
                r2.ms,
                r2.tokens_per_second,
            )
        });
        println!("IN : {raw}\nOUT: {shown:?}\n");
    }
    let long = "Hey, so what I would really like you to do, if you could, is please go through the file called src slash app dot tsx and, you know, rename the function getUser to fetchUser everywhere, and please please do not touch any of the tests, and after that run npm test and tell me what failed.";
    let reply = chat::complete(
        &target,
        &prompt::compress(),
        &format!("<transcript>{long}</transcript>"),
    );
    println!("COMPRESS: {:?}\n", reply.map(|r| (r.text, long.len())));
    // The cloud request code, pointed at this same local server: nothing leaves the PC.
    target.api = Api::OpenAi;
    target.url = format!("{}/v1", server.url);
    let r = rules(true, "off", false);
    let reply = chat::complete(
        &target,
        &prompt::system(&r),
        &prompt::user(&r, "um hello uh there my friend"),
    );
    println!(
        "OPENAI-STYLE: {:?}",
        reply.map(|r| (r.text, r.tokens_in, r.tokens_out))
    );
}

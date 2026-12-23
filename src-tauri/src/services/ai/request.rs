//! Request and reply shapes of the three kinds of API.

use serde_json::{json, Value};

use super::target::{Api, Target};

pub fn endpoint(t: &Target) -> String {
    match t.api {
        Api::Local => format!("{}/v1/chat/completions", t.url),
        Api::OpenAi => format!("{}/chat/completions", t.url),
        Api::Anthropic => format!("{}/messages", t.url),
    }
}

pub fn body(t: &Target, system: &str, user: &str) -> Value {
    let messages =
        json!([{"role": "system", "content": system}, {"role": "user", "content": user}]);
    match t.api {
        Api::Local => json!({
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": t.max_tokens,
            "chat_template_kwargs": {"enable_thinking": false},
        }),
        // Newer OpenAI models reject `max_tokens` and custom temperatures.
        Api::OpenAi if t.url.contains("api.openai.com") => json!({
            "model": t.model, "messages": messages, "max_completion_tokens": t.max_tokens,
        }),
        Api::OpenAi => json!({
            "model": t.model, "messages": messages, "max_tokens": t.max_tokens,
        }),
        Api::Anthropic => {
            let mut body = json!({
                "model": t.model,
                "max_tokens": t.max_tokens,
                "system": system,
                "messages": [{"role": "user", "content": user}],
            });
            // Haiku 4.5 has no effort setting.
            if !t.model.contains("haiku-4") {
                body["output_config"] = json!({"effort": t.effort});
            }
            body
        }
    }
}

/// The text and token counts. A reply that was cut off or refused is an error, never typed.
pub fn parse(api: Api, v: &Value) -> Result<(String, u64, u64), String> {
    let (text, stop, input, output) = if api == Api::Anthropic {
        let text: String = v["content"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|b| b["text"].as_str())
            .collect();
        let usage = &v["usage"];
        (
            Some(text),
            &v["stop_reason"],
            &usage["input_tokens"],
            &usage["output_tokens"],
        )
    } else {
        let choice = &v["choices"][0];
        let text = choice["message"]["content"].as_str().map(str::to_string);
        let usage = &v["usage"];
        (
            text,
            &choice["finish_reason"],
            &usage["prompt_tokens"],
            &usage["completion_tokens"],
        )
    };
    if matches!(
        stop.as_str(),
        Some("length" | "max_tokens" | "refusal" | "content_filter")
    ) {
        return Err("The AI reply was cut off".into());
    }
    let text = text
        .filter(|t| !t.is_empty())
        .ok_or("The AI model sent no text")?;
    Ok((
        text,
        input.as_u64().unwrap_or(0),
        output.as_u64().unwrap_or(0),
    ))
}

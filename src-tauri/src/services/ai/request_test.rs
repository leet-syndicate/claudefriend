use serde_json::json;

use super::request::parse;
use super::target::Api;

#[test]
fn reads_both_reply_shapes_and_rejects_cut_offs() {
    let claude = json!({"content": [{"type": "thinking"}, {"type": "text", "text": "Hi"}],
        "stop_reason": "end_turn", "usage": {"input_tokens": 3, "output_tokens": 1}});
    assert_eq!(parse(Api::Anthropic, &claude).unwrap(), ("Hi".into(), 3, 1));
    let cut = json!({"choices": [{"message": {"content": "Hal"}, "finish_reason": "length"}]});
    assert!(parse(Api::Local, &cut).is_err());
}

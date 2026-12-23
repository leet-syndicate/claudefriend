/// Very short phrases have nothing to rewrite and aren't worth the wait.
pub fn worth_cleaning(raw: &str, min_words: usize) -> bool {
    raw.split_whitespace().count() >= min_words
}

/// Rejects a reply so much longer than the input that the model must have answered it instead.
/// Line breaks (paragraphs) survive only with formatting on.
pub fn accept(raw: &str, reply: &str, formatting: bool) -> Option<String> {
    // Small models sometimes add an empty thinking block or repeat the transcript tags.
    let reply = reply
        .split_once("</think>")
        .map_or(reply, |(_, after)| after);
    let mut text = reply
        .replace("<transcript>", "")
        .replace("</transcript>", "")
        .replace('\r', "")
        .replace('\t', " ");
    if !formatting {
        text = text.replace('\n', " ");
    }
    let text = text.trim();
    let limit = if formatting {
        raw.len() * 3 / 2 + 40
    } else {
        raw.len() + raw.len() / 5 + 20
    };
    (!text.is_empty() && text.len() <= limit).then(|| text.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_sane_replies_only() {
        assert!(!worth_cleaning("open the file", 4) && worth_cleaning("git status", 2));
        assert_eq!(
            accept("um hello there", " Hello\nthere.\r\n", false).unwrap(),
            "Hello there."
        );
        assert_eq!(
            accept("a b c d", "A b.\r\n\r\nC d.", true).unwrap(),
            "A b.\n\nC d."
        );
        assert_eq!(
            accept("um hello", "<transcript>Hello</transcript>", false).unwrap(),
            "Hello"
        );
        assert_eq!(
            accept("um hello", "<think>\n\n</think>\n\nHello", false).unwrap(),
            "Hello"
        );
        assert!(accept("um hello there", " \n", false).is_none());
        assert!(accept("what is rust", &"a".repeat(200), false).is_none());
    }
}

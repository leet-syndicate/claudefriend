//! The engine protocol is one tab-separated line per setting; values are cleaned before sending.

/// Keeps the protocol line clean; the engine does the real validation.
pub(super) fn safe_hotkey(combo: &str) -> &str {
    if combo
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'+')
    {
        combo
    } else {
        "Ctrl+Shift+D"
    }
}

/// One protocol line, capped: the text also ends up in a prompt.
pub(super) fn vocabulary_line(text: &str) -> String {
    let terms: Vec<String> = text
        .split(['\n', ','])
        .map(|t| {
            t.chars()
                .filter(|c| !c.is_control() && !"<>".contains(*c))
                .collect::<String>()
        })
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
        .collect();
    terms.join(", ").chars().take(1500).collect()
}

/// The value if it is one of the allowed words, otherwise the middle one.
pub(super) fn pick<'a>(value: &str, allowed: &[&'a str]) -> &'a str {
    allowed
        .iter()
        .find(|a| **a == value)
        .copied()
        .unwrap_or(allowed[1])
}

/// Language codes must look like codes; anything odd falls back to auto-detect.
pub(super) fn safe_language(code: &str) -> &str {
    let valid =
        (2..=8).contains(&code.len()) && code.bytes().all(|b| b.is_ascii_lowercase() || b == b'-');
    if valid || code == "auto" {
        code
    } else {
        "auto"
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn vocabulary_is_one_clean_line() {
        let line = super::vocabulary_line(" ClaudeFriend\r\nggml,\t,<x>\n\n");
        assert_eq!(line, "ClaudeFriend, ggml, x");
        assert_eq!(super::vocabulary_line(&"a".repeat(5000)).len(), 1500);
    }
}

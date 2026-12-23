/// Long dictations are edited in pieces: a model can only write so much at once.
const MAX_WORDS: usize = 200;

/// Pieces of at most `MAX_WORDS` words, cut after a sentence where possible.
pub fn split(text: &str) -> Vec<String> {
    let mut pieces = Vec::new();
    let mut words: Vec<&str> = Vec::new();
    for word in text.split_whitespace() {
        words.push(word);
        let sentence_end = word.ends_with(['.', '?', '!', '。']);
        if words.len() >= MAX_WORDS || (sentence_end && words.len() >= MAX_WORDS / 2) {
            pieces.push(words.join(" "));
            words.clear();
        }
    }
    if !words.is_empty() {
        pieces.push(words.join(" "));
    }
    pieces
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_every_word() {
        let long = "one two three four five. ".repeat(900);
        let pieces = split(&long);
        assert!(pieces.iter().all(|p| p.split(' ').count() <= MAX_WORDS));
        assert!(pieces[0].ends_with('.'));
        assert_eq!(
            pieces.join(" "),
            long.split_whitespace().collect::<Vec<_>>().join(" ")
        );
        assert_eq!(split("no punctuation ").len(), 1);
    }
}

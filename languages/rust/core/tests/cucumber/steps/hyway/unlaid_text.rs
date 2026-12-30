const RETURN: &str = "return";

fn is_word(character: char) -> bool {
    character.is_ascii_alphanumeric() || character == '_'
}

/// The text with no white space, and no comma before a closing bracket.
fn joined_text(code: &str) -> String {
    let mut text = String::with_capacity(code.len());
    for character in code.chars().filter(|character| !character.is_whitespace()) {
        if ")]}".contains(character) && text.ends_with(',') {
            text.pop();
        }
        text.push(character);
    }
    text
}

/// Where the bracket opened at `start` closes; the end of the text when it never does.
fn closer_index(text: &str, start: usize) -> usize {
    let closer = if text[start..].starts_with('(') {
        ('(', ')')
    } else {
        ('{', '}')
    };
    let mut depth = 0;
    for (index, character) in text[start..].char_indices() {
        depth += i32::from(character == closer.0) - i32::from(character == closer.1);
        if depth == 0 {
            return start + index;
        }
    }
    text.len()
}

/// Takes out the bracket at `start` and its closer, when they hold all of one value.
fn unwrap_bracket(text: &mut String, start: usize) {
    let end = closer_index(text, start);
    let is_whole = if text[start..].starts_with('{') {
        !text[start + 1..end].contains(';')
    } else {
        text[end..].starts_with(");")
    };
    if is_whole {
        text.replace_range(end..=end, "");
        text.replace_range(start..=start, "");
    }
}

/// Whether the text before a brace ends with a Rust closure's inputs: `|a,&b|`.
fn is_after_inputs(before: &str) -> bool {
    before.strip_suffix('|').is_some_and(|before| {
        let inputs = |character: char| is_word(character) || ",&".contains(character);
        before.trim_end_matches(inputs).ends_with('|')
    })
}

/// Whether a formatter may have put the bracket at `start` around one value: a returned value, and
/// the body of a Rust closure.
fn is_wrapping(text: &str, start: usize) -> bool {
    let before = &text[..start];
    if text[start..].starts_with('{') {
        return is_after_inputs(before);
    }
    before
        .strip_suffix(RETURN)
        .is_some_and(|before| !before.ends_with(is_word))
}

/// Code with its layout taken out: no white space, and none of what a formatter adds when it
/// breaks a line (a comma before a closing bracket, parentheses around a returned value, braces
/// around the one value of a Rust closure).
pub fn unlaid_text(code: &str) -> String {
    let mut text = joined_text(code);
    let starts: Vec<_> = text
        .match_indices(['(', '{'])
        .map(|(start, _)| start)
        .filter(|start| is_wrapping(&text, *start))
        .collect();
    for start in starts.into_iter().rev() {
        unwrap_bracket(&mut text, start);
    }
    text
}

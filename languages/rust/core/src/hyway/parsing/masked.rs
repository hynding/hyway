use std::borrow::Cow;

/// What stands for each byte of a group: nothing a reader looks for.
const HIDDEN: &str = "\u{1}";

/// `text` with everything in parentheses hidden, them included, so that what is looked for in it is
/// only found outside a group. Every other character keeps its place. A text in quotes is no group,
/// nor is a parenthesis with no other to it.
pub fn masked(text: &str) -> Cow<'_, str> {
    if !text.contains('(') {
        return Cow::Borrowed(text);
    }
    let mut masked = text.to_owned();
    let mut is_quoted = false;
    let mut starts = Vec::new();
    for (place, mark) in text.match_indices(['(', ')', '"']) {
        if mark == "\"" {
            is_quoted = !is_quoted;
        } else if mark == "(" && !is_quoted {
            starts.push(place);
        } else if !is_quoted {
            let Some(start) = starts.pop() else {
                continue;
            };
            masked.replace_range(start..=place, &HIDDEN.repeat(place + 1 - start));
        }
    }
    Cow::Owned(masked)
}

use crate::hyway::replaced_matches;

const SPACE: &str = " ";
const CLOSINGS: [&str; 4] = [")", "]", "}", ">"];

/// How long the comment is that `code` starts with; `None` when it starts with none.
fn comment_length(code: &str) -> Option<usize> {
    if code.starts_with("//") {
        return Some(code.find('\n').unwrap_or(code.len()));
    }
    let said = code.strip_prefix("/*")?;
    let end = said.find("*/")?;
    Some(end + "/**/".len())
}

/// How long the Rust attribute is that `code` starts with; `None` when it starts with none.
fn attribute_length(code: &str) -> Option<usize> {
    let attribute = code.strip_prefix('#')?;
    let said = attribute.strip_prefix('!').unwrap_or(attribute);
    let end = said.strip_prefix('[')?.find(']')?;
    Some(code.len() - said.len() + end + "[]".len())
}

/// `source` with its comments, Rust attributes and layout taken out, so that a declaration reads the
/// same however it was laid out. Good for finding declarations only: what looks like a comment
/// inside a text goes too.
pub fn declared_code(source: &str) -> String {
    let code = replaced_matches(source, |_, rest| {
        Some((comment_length(rest)?, SPACE.to_owned()))
    });
    let code = replaced_matches(&code, |_, rest| {
        Some((attribute_length(rest)?, SPACE.to_owned()))
    });
    let mut code = code.split_whitespace().collect::<Vec<_>>().join(SPACE);
    // A formatter leaves a comma before a closing bracket.
    for closing in CLOSINGS {
        code = code
            .replace(&format!(", {closing}"), closing)
            .replace(&format!(",{closing}"), closing);
    }
    code
}

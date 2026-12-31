use crate::hyway::HywayExpression;

/// What code starts with that takes the first term after it, and not a method called on the whole.
const PREFIXES: [char; 3] = ['-', '!', '{'];

/// Whether code, in either language, is one term, which a method can be called on as it stands: it
/// starts with no such prefix and has no space outside its parentheses, braces and quotes.
pub fn is_one_term(code: &str) -> bool {
    let mut depth = 0;
    let mut is_quoted = false;
    !code.starts_with(PREFIXES)
        && code.chars().all(|character| {
            match character {
                '"' => is_quoted = !is_quoted,
                _ if is_quoted => {}
                '(' | '[' | '{' => depth += 1,
                ')' | ']' | '}' => depth -= 1,
                _ => {}
            }
            character != ' ' || depth != 0 || is_quoted
        })
}

/// `code` as one term, in either language: in parentheses where it is not one as it stands.
pub fn term(code: String) -> String {
    if is_one_term(&code) {
        code
    } else {
        format!("({code})")
    }
}

/// The `code` of one side of a comparison, or of what is added to a number: one term or a sum,
/// whose operators bind tighter than a comparison.
pub fn compared(code: String, side: &HywayExpression) -> String {
    match side {
        HywayExpression::Math { .. } | HywayExpression::Negate(_) => code,
        _ => term(code),
    }
}

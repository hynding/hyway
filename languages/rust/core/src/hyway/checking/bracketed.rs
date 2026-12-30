use super::top_level_parts;

/// What closes each opening bracket.
const CLOSINGS: [(char, &str); 4] = [('(', ")"), ('[', "]"), ('{', "}"), ('<', ">")];

/// What stands between a bracket and the one that closes it.
#[derive(Debug)]
pub struct Bracketed<'c> {
    pub inside: &'c str,
    /// What follows the closing bracket.
    pub rest: &'c str,
}

/// What the bracket that `code` starts with holds, and what follows it; `None` when it does not start
/// with a bracket or nothing closes it.
pub fn bracketed(code: &str) -> Option<Bracketed<'_>> {
    let opening = code.chars().next()?;
    let (_, closing) = CLOSINGS.iter().find(|(open, _)| *open == opening)?;
    let held = &code[1..];
    let parts = top_level_parts(held, closing);
    let [inside, _, ..] = parts.as_slice() else {
        return None;
    };
    let after = held.trim_start().strip_prefix(inside)?;
    let rest = after.trim_start().strip_prefix(closing)?;
    Some(Bracketed { inside, rest })
}

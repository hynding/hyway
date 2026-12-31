use super::terms::term;

/// What stands before an input's name that a longer value would come apart after.
const SIGNS: [char; 4] = ['&', '*', '!', '-'];
/// What stands after an input's name when a method is called on it or a part is taken of it.
const TAKEN: [char; 2] = ['.', '['];

/// The value one input of a wrapping is filled in with.
pub struct Filling<'v> {
    pub name: &'v str,
    pub value: String,
    /// Whether the value is borrowed already, and so handed on without another `&`.
    pub is_borrowed: bool,
}

/// The value of the input whose name `rest` starts with, up to its `_`, and what is left after it.
fn named<'f, 't>(fillings: &'f [Filling], rest: &'t str) -> Option<(&'f Filling<'f>, &'t str)> {
    let (name, left) = rest.split_once('_')?;
    let filling = fillings.iter().find(|filling| filling.name == name)?;
    Some((filling, left))
}

/// What a `called as` line writes with each input's name replaced by its value, as one term where a
/// method is called on it, a part is taken of it or a sign stands before it.
pub fn filled_call(called_as: &str, fillings: &[Filling]) -> String {
    let mut written = String::new();
    let mut rest = called_as;
    while let Some((before, after)) = rest.split_once('_') {
        written.push_str(before);
        let is_in_word = before.ends_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit());
        let Some((filling, left)) = named(fillings, after).filter(|_| !is_in_word) else {
            written.push('_');
            rest = after;
            continue;
        };
        let is_handed_on = filling.is_borrowed && before.ends_with('&');
        if is_handed_on {
            written.pop();
        }
        let is_signed = before.ends_with(SIGNS) && !is_handed_on;
        let value = filling.value.clone();
        written.push_str(&if is_signed || left.starts_with(TAKEN) {
            term(value)
        } else {
            value
        });
        rest = left;
    }
    written.push_str(rest);
    written
}

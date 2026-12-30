//! How hyway's type names are built and taken apart: `list of x`, `x or nothing`, the numbers and
//! `rule of x, y giving z` (`rule giving z` when it is asked about nothing).

pub const NOTHING: &str = "nothing";
pub const YES_OR_NO: &str = "yes or no";
pub const NUMBER: &str = "number";
pub const INTEGER: &str = "integer";
pub const COUNT: &str = "count";
pub const TEXT: &str = "text";

const LIST: &str = "list of ";
const OPTIONAL: &str = " or nothing";
const RULE: &str = "rule ";

/// A list of `type_name`.
pub fn list(type_name: &str) -> String {
    format!("{LIST}{type_name}")
}

/// One word of the events called `events`, with what it carries as its fields.
pub fn event(events: &str, word: &str) -> String {
    format!("{word} {events}")
}

pub fn is_list(type_name: &str) -> bool {
    type_name.starts_with(LIST)
}

pub fn is_optional(type_name: &str) -> bool {
    type_name.ends_with(OPTIONAL)
}

pub fn is_number(type_name: &str) -> bool {
    [COUNT, INTEGER, NUMBER].contains(&type_name)
}

/// The types of what a rule is asked about, and the type of what it gives; `None` for a type that
/// is no rule.
pub fn rule(type_name: &str) -> Option<(Vec<&str>, &str)> {
    let said = type_name.strip_prefix(RULE)?;
    if let Some(provides) = said.strip_prefix("giving ") {
        return Some((Vec::new(), provides));
    }
    let (taken, provides) = said.strip_prefix("of ")?.rsplit_once(" giving ")?;
    Some((taken.split(", ").collect(), provides))
}

pub fn is_rule(type_name: &str) -> bool {
    rule(type_name).is_some()
}

/// The type of a list's items; the type itself when it is not a list.
pub fn item(type_name: &str) -> &str {
    type_name.strip_prefix(LIST).unwrap_or(type_name)
}

/// The type without its `or nothing`.
pub fn present(type_name: &str) -> &str {
    type_name.strip_suffix(OPTIONAL).unwrap_or(type_name)
}

/// The type with `or nothing`, which a type that may already be nothing keeps as it is.
pub fn optional(type_name: &str) -> String {
    format!("{}{OPTIONAL}", present(type_name))
}

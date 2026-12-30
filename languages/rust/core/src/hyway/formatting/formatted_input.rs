use super::formatted_type;
use crate::hyway::parsing::{captures, Part};
use Part::{Is, Longest, LongestWithout, Shortest};

const DEFAULT: &str = " by default ";

/// Whether a value stands in a type's place: the input's default, which its type is read from.
fn is_value(text: &str) -> bool {
    let unsigned = text.strip_prefix('-').unwrap_or(text);
    let is_text = text.len() > 1 && text.starts_with('"') && text.ends_with('"');
    let is_word = ["yes", "no", "nothing"].contains(&text);
    let is_empty_list = text.strip_prefix("no ").is_some_and(|of| !of.is_empty());
    is_text || is_word || is_empty_list || unsigned.starts_with(|c: char| c.is_ascii_digit())
}

/// An input as `hyway format` writes it, without its `Where`: a name that is its type's own is said
/// once.
pub fn formatted_input(text: &str) -> String {
    let start = [Is("_"), LongestWithout("_"), Is("_ is ")];
    let defaulted = [&start[..], &[Shortest, Is(DEFAULT), Longest]].concat();
    let plain = [&start[..], &[Longest]].concat();
    let found = captures(&defaulted, text).or_else(|| {
        let [name, type_name] = captures(&plain, text)?;
        Some([name, type_name, ""])
    });
    let Some([name, type_name, default]) = found.filter(|[_, type_name, _]| !is_value(type_name))
    else {
        return text.to_owned();
    };
    let formatted = formatted_type(type_name);
    if !default.is_empty() {
        format!("_{name}_ is {formatted}{DEFAULT}{default}")
    } else if formatted == format!("*{name}*") {
        format!("_{name}_")
    } else {
        format!("_{name}_ is {formatted}")
    }
}

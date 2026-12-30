use super::{EARLIER_QUESTION, QUESTION};
use crate::hyway::parsing::{captures, Part};
use crate::hyway::replaced_word;
use crate::hyway::type_names::NOTHING;
use Part::{Is, Longest};

const LIST: &str = "list of ";
const OR_NOTHING: &str = " or nothing";
const TYPE_MARK: char = '*';

/// Whether the character may stand in a type.
fn is_type_character(character: char) -> bool {
    character.is_ascii_lowercase() || character.is_ascii_digit() || "<>, ".contains(character)
}

/// Reads `rule of <types> giving <type>`, with stars; `None` when `type_name` is not one.
fn starred_rule(type_name: &str) -> Option<String> {
    let asking = [Is("rule of "), Longest, Is(" giving "), Longest];
    let (inputs, given) = if let Some([inputs, given]) = captures(&asking, type_name) {
        let inputs = inputs.split(',').enumerate().map(|(place, input)| {
            let input = if place == 0 {
                input
            } else {
                input.trim_start_matches(' ')
            };
            starred(input)
        });
        let inputs: Vec<String> = inputs.collect();
        (format!("of {} ", inputs.join(", ")), given)
    } else {
        let [given] = captures(&[Is("rule giving "), Longest], type_name)?;
        (String::new(), given)
    };
    let given = if given == QUESTION {
        given.to_owned()
    } else {
        starred(given)
    };
    Some(format!("rule {inputs}giving {given}"))
}

fn starred(type_name: &str) -> String {
    if let Some(rule) = starred_rule(type_name) {
        return rule;
    }
    if let Some([present]) = captures(&[Longest, Is(OR_NOTHING)], type_name) {
        return format!("{}{OR_NOTHING}", starred(present));
    }
    if let Some([item]) = captures(&[Is(LIST), Longest], type_name) {
        return format!("{LIST}{}", starred(item));
    }
    let is_placeholder = captures::<1>(&[Is("<"), Longest, Is(">")], type_name).is_some();
    if is_placeholder || type_name == NOTHING {
        type_name.to_owned()
    } else {
        format!("*{type_name}*")
    }
}

/// A type with a star on each side of every name in it, and `yes or no` for the earlier `boolean`.
/// What is not a type is given back as it is.
pub fn formatted_type(text: &str) -> String {
    let type_name = replaced_word(&text.replace(TYPE_MARK, ""), EARLIER_QUESTION, QUESTION);
    if !type_name.is_empty() && type_name.chars().all(is_type_character) {
        starred(&type_name)
    } else {
        text.to_owned()
    }
}

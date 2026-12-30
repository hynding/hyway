//! How Rust's parsing module names its functions, and how step code calls them.

use crate::hyway::writing::rust::{snake_name, Ownership};
use crate::hyway::writing::steps::{FormKind, WrittenForm, NOTHING_TEXT};

/// The function that reads the table of the options.
pub const OPTIONS_READER: &str = "parse_options";
/// The function that reads rows of counts from one text.
pub const ROWS_READER: &str = "parse_count_rows";
/// The function that gives the message a creation is refused with.
pub const REFUSAL: &str = "refusal_message";

/// The function that reads a table of what is called `base`.
pub fn table_reader(base: &str) -> String {
    format!("parse_{}_table", snake_name(base))
}

/// The function that reads one value of the type `base` from its text.
pub fn reader(base: &str) -> String {
    format!("parse_{}", snake_name(base))
}

/// The function that writes one value as a scenario writes it.
pub fn writer(base: &str, kind: FormKind) -> String {
    let ending = if kind == FormKind::Choice {
        "name"
    } else {
        "text"
    };
    format!("{}_{ending}", snake_name(base))
}

/// A text to split at: a `char` when it is one character, as Clippy asks.
pub fn splitter(separator: &str) -> String {
    if separator.len() == 1 {
        format!("'{separator}'")
    } else {
        format!("\"{separator}\"")
    }
}

/// The value the text in `code` stands for.
pub fn read(form: &WrittenForm, code: &str) -> String {
    if form.kind == FormKind::Rows {
        return format!("{ROWS_READER}(&{code})");
    }
    let reader = reader(&form.base);
    if !form.is_list {
        return format!("{reader}(&{code})");
    }
    let splitter = splitter(form.separator);
    format!("{code}.split({splitter}).map({reader}).collect::<Vec<_>>()")
}

/// How the values of a list are gone through one by one: copied, or lent where they cannot be.
pub fn items(form: &WrittenForm, ownership: &Ownership) -> &'static str {
    if ownership.is_copied(&form.base) {
        ".iter().copied()"
    } else {
        ".iter()"
    }
}

/// The value in `code` as a scenario writes it.
pub fn written(form: &WrittenForm, ownership: &Ownership, code: &str) -> String {
    let writer = writer(&form.base, form.kind);
    if !form.is_list {
        return if form.is_optional {
            format!("{code}.map_or({NOTHING_TEXT}, {writer})")
        } else {
            format!("{writer}({code})")
        };
    }
    let (items, separator) = (items(form, ownership), form.separator);
    let joined = format!("{items}.map({writer}).collect::<Vec<_>>().join(\"{separator}\")");
    if form.is_optional {
        format!("{code}.map_or({NOTHING_TEXT}.to_string(), |found| found{joined})")
    } else {
        format!("{code}{joined}")
    }
}

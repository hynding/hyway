//! How TypeScript's parsing module names its functions, and how step code calls them.

use crate::hyway::writing::steps::{FormKind, WrittenForm, NOTHING_TEXT};
use crate::patterns::naming_conventions::{camel_case, pascal_case};

/// The function that reads the table of the options.
pub const OPTIONS_READER: &str = "parseOptions";
/// The function that reads rows of counts from one text.
pub const ROWS_READER: &str = "parseCountRows";

/// The function that reads a table of what is called `base`.
pub fn table_reader(base: &str) -> String {
    format!("parse{}Table", pascal_case(base))
}

/// The function that reads one value of the type `base` from its text.
pub fn reader(base: &str) -> String {
    format!("parse{}", pascal_case(base))
}

/// The function that writes one value as a scenario writes it. A number is written, as it is read,
/// by TypeScript's own function, which passes over spaces around it.
pub fn writer(base: &str, kind: FormKind) -> String {
    match kind {
        FormKind::Number => "String".to_owned(),
        FormKind::Choice => format!("{}Name", camel_case(base)),
        FormKind::Pattern | FormKind::Rows => format!("{}Text", camel_case(base)),
    }
}

/// The value the text in `code` stands for.
pub fn read(form: &WrittenForm, code: &str) -> String {
    let reader = match form.kind {
        FormKind::Rows => return format!("{ROWS_READER}({code})"),
        FormKind::Number => "Number".to_owned(),
        _ => reader(&form.base),
    };
    if form.is_list {
        format!("{code}.split(\"{}\").map({reader})", form.separator)
    } else {
        format!("{reader}({code})")
    }
}

/// The value in `code` as a scenario writes it.
pub fn written(form: &WrittenForm, code: &str) -> String {
    let writer = writer(&form.base, form.kind);
    let separator = form.separator;
    match (form.is_list, form.is_optional) {
        (true, true) => {
            format!("{code}?.map({writer}).join(\"{separator}\") ?? {NOTHING_TEXT}")
        }
        (true, false) => format!("{code}.map({writer}).join(\"{separator}\")"),
        (false, true) => format!("{code} === null ? {NOTHING_TEXT} : {writer}({code})"),
        (false, false) => format!("{writer}({code})"),
    }
}

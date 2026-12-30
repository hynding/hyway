/// What a map names, in its `naming` section.
pub const NAMING_KEYS: [&str; 6] = [
    "function",
    "predicate",
    "transition",
    "creation",
    "type",
    "constant",
];

/// A section of a map and the keys it says something for. A `{name}` in a key stands for code that
/// is already written, and what the map says for the key puts it in its place.
pub type Section = (&'static str, &'static [&'static str]);

pub const NAMING: Section = ("naming", &NAMING_KEYS);
pub const TYPES: Section = (
    "types",
    &[
        "number",
        "integer",
        "count",
        "yes or no",
        "text",
        "list of {item}",
        "{type} or nothing",
    ],
);
pub const VALUES: Section = ("values", &["yes", "no", "nothing"]);
pub const OPERATIONS: Section = (
    "operations",
    &[
        "smaller of {a} and {b}",
        "larger of {a} and {b}",
        "{a} divided down by {b}",
        "{a} modulo {b}",
        "{value} is nothing",
        "{value} is not nothing",
        "{list} is empty",
        "{list} is not empty",
    ],
);

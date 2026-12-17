/// A value that JSON can hold. Numbers are `f64`, as in JavaScript, and object entries keep
/// JavaScript's key order: integer-like keys first in ascending order, then the rest as inserted.
#[derive(Debug, Clone, PartialEq)]
pub enum JsonValue {
    /// `null`.
    Null,
    /// `true` or `false`.
    Bool(bool),
    /// A number, which may also be NaN or infinite when it comes from YAML.
    Number(f64),
    /// A string.
    String(String),
    /// An array of values.
    Array(Vec<JsonValue>),
    /// An object's entries, in JavaScript's key order and with unique keys.
    Object(Vec<(String, JsonValue)>),
}

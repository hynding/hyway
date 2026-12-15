/// A value that JSON can hold. Numbers are `f64`, as in JavaScript, and object entries keep
/// JavaScript's key order: integer-like keys first in ascending order, then the rest as inserted.
#[derive(Debug, Clone, PartialEq)]
pub enum JsonValue {
    Null,
    Bool(bool),
    Number(f64),
    String(String),
    Array(Vec<JsonValue>),
    Object(Vec<(String, JsonValue)>),
}

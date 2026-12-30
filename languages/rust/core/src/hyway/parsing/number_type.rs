/// The type of a number as written: with a point a number, below zero an integer, else a count.
pub fn number_type(text: &str) -> &'static str {
    if text.contains('.') {
        "number"
    } else if text.starts_with('-') {
        "integer"
    } else {
        "count"
    }
}

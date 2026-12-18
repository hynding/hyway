use std::fmt::Write;

use super::{number_text, JsonOptions, JsonValue};

/// Most spaces per indentation level, as in JavaScript's `JSON.stringify`.
pub const MAX_JSON_INDENT: usize = 10;

/// JSON text for `value`, written like JavaScript's `JSON.stringify(value, null, indent)`:
/// NaN and infinities become `null`, and an indent of 0 writes one line.
///
/// # Panics
/// When `options.indent` is above 10, with "indent must be between 0 and 10".
#[must_use]
pub fn json_text(value: &JsonValue, options: &JsonOptions) -> String {
    assert!(
        options.indent <= MAX_JSON_INDENT,
        "indent must be between 0 and {MAX_JSON_INDENT}"
    );
    let mut text = String::new();
    write_value(
        &mut text,
        value,
        &Layout {
            indent: options.indent,
            level: 0,
        },
    );
    text
}

struct Layout {
    indent: usize,
    level: usize,
}

impl Layout {
    fn nested(&self) -> Layout {
        Layout {
            indent: self.indent,
            level: self.level + 1,
        }
    }

    fn new_line(&self) -> String {
        if self.indent == 0 {
            return String::new();
        }
        format!("\n{}", " ".repeat(self.indent * self.level))
    }
}

fn write_value(text: &mut String, value: &JsonValue, layout: &Layout) {
    match value {
        JsonValue::Null => text.push_str("null"),
        JsonValue::Bool(flag) => text.push_str(if *flag { "true" } else { "false" }),
        JsonValue::Number(number) => text.push_str(&json_number(*number)),
        JsonValue::String(string) => write_string(text, string),
        JsonValue::Array(items) => write_array(text, items, layout),
        JsonValue::Object(entries) => write_object(text, entries, layout),
    }
}

fn json_number(number: f64) -> String {
    if number.is_finite() {
        number_text(number)
    } else {
        "null".to_string()
    }
}

fn write_array(text: &mut String, items: &[JsonValue], layout: &Layout) {
    if items.is_empty() {
        text.push_str("[]");
        return;
    }
    let inner = layout.nested();
    text.push('[');
    for (index, item) in items.iter().enumerate() {
        if index > 0 {
            text.push(',');
        }
        text.push_str(&inner.new_line());
        write_value(text, item, &inner);
    }
    text.push_str(&layout.new_line());
    text.push(']');
}

fn write_object(text: &mut String, entries: &[(String, JsonValue)], layout: &Layout) {
    if entries.is_empty() {
        text.push_str("{}");
        return;
    }
    let inner = layout.nested();
    let separator = if layout.indent == 0 { ":" } else { ": " };
    text.push('{');
    for (index, (key, value)) in entries.iter().enumerate() {
        if index > 0 {
            text.push(',');
        }
        text.push_str(&inner.new_line());
        write_string(text, key);
        text.push_str(separator);
        write_value(text, value, &inner);
    }
    text.push_str(&layout.new_line());
    text.push('}');
}

/// Writes a quoted JSON string, escaping what `JSON.stringify` escapes.
pub(crate) fn write_string(text: &mut String, string: &str) {
    text.push('"');
    for ch in string.chars() {
        match ch {
            '"' => text.push_str("\\\""),
            '\\' => text.push_str("\\\\"),
            '\u{8}' => text.push_str("\\b"),
            '\u{c}' => text.push_str("\\f"),
            '\n' => text.push_str("\\n"),
            '\r' => text.push_str("\\r"),
            '\t' => text.push_str("\\t"),
            control if (control as u32) < 0x20 => {
                write!(text, "\\u{:04x}", control as u32).expect("writing to a String cannot fail");
            }
            other => text.push(other),
        }
    }
    text.push('"');
}

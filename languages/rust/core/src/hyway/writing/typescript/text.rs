use crate::data_formats::json::{json_text, JsonOptions, JsonValue};
use crate::hyway::writing::Written;
use crate::hyway::{HywayExpression, HywayTextPart};

/// A text as TypeScript: a string, or a template where it has values in it, each written by
/// `value`.
pub fn text_code(parts: &[HywayTextPart], value: impl Fn(&HywayExpression) -> Written) -> Written {
    let mut text = String::new();
    let mut is_plain = true;
    for part in parts {
        match part {
            HywayTextPart::Words(words) => text.push_str(words),
            HywayTextPart::Held(held) => {
                is_plain = false;
                text.extend(["${", &value(held)?, "}"]);
            }
        }
    }
    Ok(if is_plain {
        json_text(&JsonValue::String(text), &JsonOptions { indent: 0 })
    } else {
        format!("`{text}`")
    })
}

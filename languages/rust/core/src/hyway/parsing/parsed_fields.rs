use crate::data_formats::json::{number_text, JsonValue};
use crate::data_formats::yaml::{parsed_yaml, YamlError};
use crate::hyway::HywayField;

/// A field that is its name alone (`status`), at any depth, stands for `status: status`.
fn full_line(line: &str) -> String {
    let name = line.trim_start_matches(' ');
    let is_bare_name = name.starts_with(|first: char| first.is_ascii_lowercase());
    if is_bare_name && !name.contains(':') {
        format!("{line}: {name}")
    } else {
        line.to_owned()
    }
}

/// A single value as text; `None` for a map, a list or nothing.
fn plain_text(value: &JsonValue) -> Option<String> {
    match value {
        JsonValue::String(text) => Some(text.clone()),
        JsonValue::Number(number) => Some(number_text(*number)),
        JsonValue::Bool(answer) => Some(answer.to_string()),
        JsonValue::Null | JsonValue::Array(_) | JsonValue::Object(_) => None,
    }
}

fn entries(value: &JsonValue) -> &[(String, JsonValue)] {
    match value {
        JsonValue::Object(entries) => entries,
        _ => &[],
    }
}

fn field(name: &str, value: &JsonValue) -> HywayField {
    let entries = entries(value);
    let keys: std::collections::BTreeMap<_, _> = entries
        .iter()
        .filter_map(|(key, entry)| Some((key.clone(), plain_text(entry)?)))
        .collect();
    let type_name = match value {
        JsonValue::String(type_name) => type_name.clone(),
        _ => keys.get("type").cloned().unwrap_or_default(),
    };
    HywayField {
        name: name.to_owned(),
        type_name,
        keys,
        fields: entries
            .iter()
            .map(|(key, entry)| field(key, entry))
            .collect(),
    }
}

/// Reads a block of fields or choice words: `name: type`, a bare name, or a name with keys of its
/// own.
pub fn parsed_fields(text: &str) -> Result<Vec<HywayField>, YamlError> {
    let lines: Vec<String> = text.split('\n').map(full_line).collect();
    let fields = parsed_yaml(&lines.join("\n"))?;
    Ok(entries(&fields)
        .iter()
        .map(|(name, value)| field(name, value))
        .collect())
}

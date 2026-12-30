use std::collections::BTreeMap;

use super::{HywayError, HywaySettings};
use crate::data_formats::json::{json_text, JsonOptions, JsonValue};
use crate::data_formats::yaml::parsed_yaml;

/// The version of the format this library reads.
const FORMAT_VERSION: f64 = 1.0;

/// The texts of a map; `None` when the value is no map or holds anything else.
fn texts(value: JsonValue) -> Option<BTreeMap<String, String>> {
    let JsonValue::Object(entries) = value else {
        return None;
    };
    let texts = entries.into_iter().map(|(name, value)| match value {
        JsonValue::String(text) => Some((name, text)),
        _ => None,
    });
    texts.collect()
}

/// The settings a project's `hyway.yaml` holds.
///
/// # Errors
/// A `HywayError` when the text is not YAML, when the settings are for another version of the format,
/// and when `formatters` does not give a command by file ending.
pub fn parsed_hyway_settings(text: &str) -> Result<HywaySettings, HywayError> {
    let mut entries: BTreeMap<String, JsonValue> = match parsed_yaml(text)? {
        JsonValue::Object(entries) => entries.into_iter().collect(),
        _ => BTreeMap::new(),
    };
    let version = entries.remove("hyway").unwrap_or(JsonValue::Null);
    if version != JsonValue::Number(FORMAT_VERSION) {
        let found = json_text(&version, &JsonOptions { indent: 0 });
        return Err(HywayError::new(format!(
            "this hyway reads version {FORMAT_VERSION} of the format, not {found}"
        )));
    }
    let formatters = match entries.remove("formatters") {
        None | Some(JsonValue::Null) => BTreeMap::new(),
        Some(formatters) => texts(formatters)
            .ok_or_else(|| HywayError::new("formatters is not a map of file endings"))?,
    };
    Ok(HywaySettings { formatters })
}

use super::{yaml_text, YamlOptions};
use crate::data_formats::json::{parsed_json, JsonError};

/// A YAML document for JSON text, laid out like js-yaml's `dump`.
///
/// # Errors
/// A `JsonError` when the text is not valid JSON.
///
/// # Panics
/// On an invalid option, as `yaml_text` does.
pub fn yaml_from_json(json: &str, options: &YamlOptions) -> Result<String, JsonError> {
    let value = parsed_json(json)?;
    Ok(yaml_text(&value, options))
}

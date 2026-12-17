use super::{parsed_yaml, YamlError};
use crate::data_formats::json::{json_text, JsonOptions};

/// JSON text for a single YAML document. NaN and infinities become `null`, as in `JSON.stringify`.
///
/// # Errors
/// A `YamlError` when the YAML is not one valid document.
///
/// # Panics
/// When `options.indent` is above 10, with "indent must be between 0 and 10".
pub fn json_from_yaml(yaml: &str, options: &JsonOptions) -> Result<String, YamlError> {
    let value = parsed_yaml(yaml)?;
    Ok(json_text(&value, options))
}

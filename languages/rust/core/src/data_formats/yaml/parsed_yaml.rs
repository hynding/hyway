use super::parsing::Parser;
use super::YamlError;
use crate::data_formats::json::JsonValue;

/// The value of a single YAML document, read with the YAML 1.2 core schema like js-yaml's `load`.
///
/// # Errors
/// A `YamlError` when the text is not one valid document.
pub fn parsed_yaml(text: &str) -> Result<JsonValue, YamlError> {
    Parser::new(text)?.read_single_document()
}

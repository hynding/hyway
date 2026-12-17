use super::printing::Writer;
use super::YamlOptions;
use crate::data_formats::json::JsonValue;

/// A YAML document for `value` in block style, laid out like js-yaml's `dump`.
///
/// # Panics
/// When `options.indent` is 0, with "indent must be at least 1", and when `options.line_width`
/// is `Some(0)`, with "line width must be at least 1, or -1 for no limit".
#[must_use]
pub fn yaml_text(value: &JsonValue, options: &YamlOptions) -> String {
    assert!(options.indent >= 1, "indent must be at least 1");
    assert!(
        options.line_width != Some(0),
        "line width must be at least 1, or -1 for no limit"
    );
    Writer::new(options).write_document(value)
}

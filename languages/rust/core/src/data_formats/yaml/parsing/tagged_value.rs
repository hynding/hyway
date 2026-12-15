use super::resolved_scalar::{boolean_scalar, float_scalar, integer_scalar, is_null_scalar, IntegerForms};
use super::tag::STANDARD_TAG_PREFIX;
use crate::data_formats::json::JsonValue;

/// What a composed node holds; `Empty` is a node with properties but no content.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum NodeKind {
    Scalar,
    Sequence,
    Mapping,
    Alias,
    Empty,
}

impl NodeKind {
    fn name(self) -> &'static str {
        match self {
            NodeKind::Scalar => "scalar",
            NodeKind::Sequence => "sequence",
            NodeKind::Mapping => "mapping",
            NodeKind::Alias => "alias",
            NodeKind::Empty => "empty",
        }
    }
}

/// The value of a node whose explicit `tag` the core schema knows: str, null, bool, int, float,
/// seq or map. `source` is a scalar's text; the error says why the tag does not fit.
pub(super) fn tagged_value(tag: &str, kind: NodeKind, value: JsonValue, source: &str) -> Result<JsonValue, String> {
    let name = tag.strip_prefix(STANDARD_TAG_PREFIX);
    match kind {
        NodeKind::Scalar | NodeKind::Empty => tagged_scalar(tag, name, kind, source),
        NodeKind::Sequence if name == Some("seq") => Ok(value),
        NodeKind::Mapping if name == Some("map") => Ok(value),
        _ => Err(format!("unknown {} tag !<{tag}>", kind.name())),
    }
}

fn tagged_scalar(tag: &str, name: Option<&str>, kind: NodeKind, source: &str) -> Result<JsonValue, String> {
    let value = match name {
        Some("seq") if kind == NodeKind::Empty => Some(JsonValue::Array(Vec::new())),
        Some("map") if kind == NodeKind::Empty => Some(JsonValue::Object(Vec::new())),
        Some("str") => Some(JsonValue::String(source.to_string())),
        Some("null") => is_null_scalar(source).then_some(JsonValue::Null),
        Some("bool") => boolean_scalar(source).map(JsonValue::Bool),
        Some("int") => integer_scalar(source, IntegerForms::Explicit).map(JsonValue::Number),
        Some("float") => float_scalar(source).map(JsonValue::Number),
        _ => return Err(format!("unknown scalar tag !<{tag}>")),
    };
    value.ok_or_else(|| format!("cannot resolve a node with !<{tag}> explicit tag"))
}

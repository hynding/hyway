use super::node::{Node, NodeKind};
use super::resolved_scalar::{
    boolean_scalar, float_scalar, integer_scalar, is_null_scalar, IntegerForms,
};
use super::tag::STANDARD_TAG_PREFIX;
use crate::data_formats::json::JsonValue;

/// The value of a node whose explicit `tag` the core schema knows: str, null, bool, int, float,
/// seq or map. The error says why the tag does not fit the node.
pub(super) fn tagged_value(tag: &str, node: Node) -> Result<JsonValue, String> {
    let name = tag.strip_prefix(STANDARD_TAG_PREFIX);
    match node.kind {
        NodeKind::Scalar | NodeKind::Empty => tagged_scalar(tag, &node),
        NodeKind::Sequence if name == Some("seq") => Ok(node.value),
        NodeKind::Mapping if name == Some("map") => Ok(node.value),
        kind => Err(format!("unknown {} tag !<{tag}>", kind.name())),
    }
}

fn tagged_scalar(tag: &str, node: &Node) -> Result<JsonValue, String> {
    let source = node.source.as_str();
    let is_empty = node.kind == NodeKind::Empty;
    let value = match tag.strip_prefix(STANDARD_TAG_PREFIX) {
        Some("seq") if is_empty => Some(JsonValue::Array(Vec::new())),
        Some("map") if is_empty => Some(JsonValue::Object(Vec::new())),
        Some("str") => Some(JsonValue::String(source.to_string())),
        Some("null") => is_null_scalar(source).then_some(JsonValue::Null),
        Some("bool") => boolean_scalar(source).map(JsonValue::Bool),
        Some("int") => integer_scalar(source, IntegerForms::Explicit).map(JsonValue::Number),
        Some("float") => float_scalar(source).map(JsonValue::Number),
        _ => return Err(format!("unknown scalar tag !<{tag}>")),
    };
    value.ok_or_else(|| format!("cannot resolve a node with !<{tag}> explicit tag"))
}

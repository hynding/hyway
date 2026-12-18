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
    pub(super) fn name(self) -> &'static str {
        match self {
            NodeKind::Scalar => "scalar",
            NodeKind::Sequence => "sequence",
            NodeKind::Mapping => "mapping",
            NodeKind::Alias => "alias",
            NodeKind::Empty => "empty",
        }
    }
}

/// A node's value with what it was read as; `source` is a scalar's text before its type was resolved.
pub(super) struct Node {
    pub kind: NodeKind,
    pub value: JsonValue,
    pub source: String,
}

impl Node {
    pub(super) fn new(kind: NodeKind, value: JsonValue) -> Node {
        Node {
            kind,
            value,
            source: String::new(),
        }
    }

    pub(super) fn empty() -> Node {
        Node::new(NodeKind::Empty, JsonValue::Null)
    }

    pub(super) fn scalar(value: JsonValue, source: String) -> Node {
        Node {
            kind: NodeKind::Scalar,
            value,
            source,
        }
    }
}

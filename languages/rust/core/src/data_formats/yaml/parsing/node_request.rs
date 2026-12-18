/// Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Context {
    FlowIn,
    FlowOut,
    BlockIn,
    BlockOut,
}

impl Context {
    /// Whether a node here may use block styles: block scalars and block collections.
    pub fn is_block(self) -> bool {
        matches!(self, Context::BlockOut | Context::BlockIn)
    }
}

/// Where a node is asked for: its parent's indentation, its context, whether it may start after
/// line breaks and whether it may start a compact collection.
pub(super) struct NodeRequest {
    pub parent_indent: i64,
    pub context: Context,
    pub can_seek: bool,
    pub can_be_compact: bool,
}

impl NodeRequest {
    /// A node that may not seek past line breaks and may start a compact collection.
    pub fn in_place(parent_indent: i64, context: Context) -> Self {
        NodeRequest {
            parent_indent,
            context,
            can_seek: false,
            can_be_compact: true,
        }
    }
}

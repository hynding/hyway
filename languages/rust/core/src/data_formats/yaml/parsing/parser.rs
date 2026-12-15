use std::collections::HashMap;

use super::anchors::Anchors;
use super::block_scalar::read_block_scalar;
use super::cursor::{Cursor, CursorState, ANY_INDENT};
use super::directives::read_directives;
use super::double_quoted_scalar::read_double_quoted_scalar;
use super::node::{Node, NodeKind};
use super::node_name::{read_node_name, NameKind};
use super::plain_scalar::{read_plain_scalar, PlainContext};
use super::resolved_scalar::resolved_scalar;
use super::single_quoted_scalar::read_single_quoted_scalar;
use super::tag::{read_tag, Tag};
use super::tagged_value::tagged_value;
use super::ParseResult;
use crate::data_formats::json::JsonValue;

/// Deepest nesting of collections a document may have.
const MAX_YAML_DEPTH: usize = 100;
const DOCUMENT_MARKER_LENGTH: usize = 3;

/// Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Context {
    FlowIn,
    FlowOut,
    BlockIn,
    BlockOut,
}

/// A node's tag and anchor, read before its content.
pub(super) struct Properties {
    pub tag: Option<Tag>,
    pub tag_position: usize,
    pub anchor: Option<String>,
}

pub(super) struct ComposeOptions {
    pub allow_to_seek: bool,
    pub allow_compact: bool,
}

/// Options for a node that may not seek past line breaks and may start a compact collection.
pub(super) const IN_PLACE: ComposeOptions = ComposeOptions { allow_to_seek: false, allow_compact: true };

/// What reading a node's properties found out about where its content starts.
struct PropertyScan {
    properties: Properties,
    property_start: Option<CursorState>,
    /// The sign of the content's indentation against its parent's: 1 deeper, 0 same, -1 less.
    indent_status: i64,
    at_new_line: bool,
    allow_block_collections: bool,
}

struct ContentRequest {
    property_start: Option<CursorState>,
    flow_indent: i64,
    block_indent: i64,
    context: Context,
    allow_block_styles: bool,
    allow_block_collections: bool,
}

/// Reads every document of a YAML stream into JSON values.
pub(in crate::data_formats::yaml) struct Parser {
    pub(super) cursor: Cursor,
    pub(super) anchors: Anchors,
    handles: HashMap<String, String>,
    depth: usize,
}

impl Parser {
    pub fn new(source: &str) -> ParseResult<Parser> {
        Ok(Parser { cursor: Cursor::new(source)?, anchors: Anchors::default(), handles: HashMap::new(), depth: 0 })
    }

    /// The value of the stream's only document; fails when it has none or more than one.
    pub fn read_single_document(mut self) -> ParseResult<JsonValue> {
        let mut documents = self.read_documents()?;
        if documents.is_empty() {
            return Err(self.cursor.fail_at(0, "expected a document, but the input is empty"));
        }
        if documents.len() > 1 {
            return Err(self.cursor.fail_at(documents[1].1, "expected a single document in the stream, but found more"));
        }
        Ok(documents.remove(0).0)
    }

    fn read_documents(&mut self) -> ParseResult<Vec<(JsonValue, usize)>> {
        let mut documents = Vec::new();
        self.skip_first_indent();
        while self.cursor.position + 1 < self.cursor.length {
            if let Some(document) = self.read_document()? {
                documents.push(document);
            }
        }
        Ok(documents)
    }

    fn skip_first_indent(&mut self) {
        while self.cursor.peek() == ' ' {
            self.cursor.line_indent += 1;
            self.cursor.position += 1;
        }
    }

    fn read_document(&mut self) -> ParseResult<Option<(JsonValue, usize)>> {
        self.anchors = Anchors::default();
        let directives = read_directives(&mut self.cursor)?;
        self.handles = directives.handles;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        let position = self.cursor.position;
        let has_start_marker = self.cursor.line_indent == 0 && self.cursor.peek() == '-' && self.cursor.is_at_document_separator();
        if has_start_marker {
            self.cursor.position += DOCUMENT_MARKER_LENGTH;
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
        } else if directives.count > 0 {
            return Err(self.cursor.fail("directives end mark is expected"));
        }
        let parent_indent = self.cursor.line_indent - 1;
        let node = self.compose(parent_indent, Context::BlockOut, &IN_PLACE)?;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        let document = match node {
            Some(node) => Some((node.value, position)),
            None if has_start_marker => Some((JsonValue::Null, position)),
            None => None,
        };
        if self.cursor.is_at_line_start_separator() {
            self.skip_document_end()?;
            return Ok(document);
        }
        if self.cursor.position + 1 < self.cursor.length {
            return Err(self.cursor.fail("end of the stream or a document separator is expected"));
        }
        Ok(document)
    }

    fn skip_document_end(&mut self) -> ParseResult<()> {
        if self.cursor.peek() != '.' {
            return Ok(());
        }
        self.cursor.position += DOCUMENT_MARKER_LENGTH;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        Ok(())
    }

    pub(super) fn compose(&mut self, parent_indent: i64, context: Context, options: &ComposeOptions) -> ParseResult<Option<Node>> {
        if self.depth >= MAX_YAML_DEPTH {
            return Err(self.cursor.fail(&format!("nesting exceeded maxDepth ({MAX_YAML_DEPTH})")));
        }
        self.depth += 1;
        let node = self.compose_within_depth(parent_indent, context, options);
        self.depth -= 1;
        node
    }

    fn compose_within_depth(&mut self, parent_indent: i64, context: Context, options: &ComposeOptions) -> ParseResult<Option<Node>> {
        let allow_block_styles = matches!(context, Context::BlockOut | Context::BlockIn);
        let mut scan = self.read_properties(parent_indent, allow_block_styles, options)?;
        let allow_block_collections = scan.allow_block_collections && (scan.at_new_line || options.allow_compact);
        let mut content = None;
        if scan.indent_status == 1 || context == Context::BlockOut {
            let flow_indent = if matches!(context, Context::FlowIn | Context::FlowOut) { parent_indent } else { parent_indent + 1 };
            let block_indent = (self.cursor.position - self.cursor.line_start) as i64;
            if scan.indent_status == 1 {
                let property_start = scan.property_start;
                let request = ContentRequest { property_start, flow_indent, block_indent, context, allow_block_styles, allow_block_collections };
                content = self.read_content(&request, &mut scan.properties)?;
            } else if scan.indent_status == 0 && allow_block_collections {
                content = self.read_block_sequence(block_indent)?;
            }
        }
        self.apply_properties(scan.properties, content)
    }

    // Reads any tag and anchor before the content, noting whether a line break followed them.
    fn read_properties(&mut self, parent_indent: i64, allow_block_styles: bool, options: &ComposeOptions) -> ParseResult<PropertyScan> {
        let properties = Properties { tag: None, tag_position: self.cursor.position, anchor: None };
        let mut scan = PropertyScan { properties, property_start: None, indent_status: 1, at_new_line: false, allow_block_collections: allow_block_styles };
        if options.allow_to_seek && self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
            scan.at_new_line = true;
            scan.indent_status = (self.cursor.line_indent - parent_indent).signum();
        }
        if scan.indent_status != 1 {
            return Ok(scan);
        }
        // Keeps reading properties even after a line break changes the indentation, as js-yaml does.
        loop {
            let ch = self.cursor.peek();
            let before = self.cursor.save();
            let properties = &scan.properties;
            if scan.at_new_line && ((ch == '!' && properties.tag.is_some()) || (ch == '&' && properties.anchor.is_some())) {
                break;
            }
            if !self.read_property(&mut scan.properties)? {
                break;
            }
            scan.property_start.get_or_insert(before);
            if self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
                scan.at_new_line = true;
                scan.allow_block_collections = allow_block_styles;
                scan.indent_status = (self.cursor.line_indent - parent_indent).signum();
            } else {
                scan.allow_block_collections = false;
            }
        }
        Ok(scan)
    }

    fn read_content(&mut self, request: &ContentRequest, properties: &mut Properties) -> ParseResult<Option<Node>> {
        if request.allow_block_collections {
            if let Some(sequence) = self.read_block_sequence(request.block_indent)? {
                return Ok(Some(sequence));
            }
            if let Some(mapping) = self.read_block_mapping(request.block_indent, request.flow_indent)? {
                return Ok(Some(mapping));
            }
        }
        if let Some(flow) = self.read_flow_collection(request.flow_indent)? {
            return Ok(Some(flow));
        }
        let ch = self.cursor.peek();
        if let Some(property_start) = request.property_start {
            if request.allow_block_styles && !request.allow_block_collections && ch != '|' && ch != '>' {
                if let Some(mapping) = self.read_block_mapping_from_property(property_start, request.flow_indent, properties)? {
                    return Ok(Some(mapping));
                }
            }
        }
        if let Some(text) = self.read_quoted(request)? {
            return Ok(Some(Node::scalar(JsonValue::String(text.clone()), text)));
        }
        if self.cursor.peek() == '*' {
            return self.read_alias(properties).map(Some);
        }
        let plain_context = if request.context == Context::FlowIn { PlainContext::Flow } else { PlainContext::Block };
        let Some(plain) = read_plain_scalar(&mut self.cursor, request.flow_indent, plain_context)? else {
            return Ok(None);
        };
        let value = if properties.tag.is_none() { resolved_scalar(&plain) } else { JsonValue::String(plain.clone()) };
        Ok(Some(Node::scalar(value, plain)))
    }

    fn read_quoted(&mut self, request: &ContentRequest) -> ParseResult<Option<String>> {
        if request.allow_block_styles {
            if let Some(text) = read_block_scalar(&mut self.cursor, request.flow_indent)? {
                return Ok(Some(text));
            }
        }
        if let Some(text) = read_single_quoted_scalar(&mut self.cursor, request.flow_indent)? {
            return Ok(Some(text));
        }
        read_double_quoted_scalar(&mut self.cursor, request.flow_indent)
    }

    fn read_property(&mut self, properties: &mut Properties) -> ParseResult<bool> {
        let ch = self.cursor.peek();
        if ch == '!' {
            if properties.tag.is_some() {
                return Err(self.cursor.fail("duplication of a tag property"));
            }
            properties.tag_position = self.cursor.position;
            properties.tag = Some(read_tag(&mut self.cursor, &self.handles)?);
            return Ok(true);
        }
        if ch != '&' {
            return Ok(false);
        }
        if properties.anchor.is_some() {
            return Err(self.cursor.fail("duplication of an anchor property"));
        }
        properties.anchor = Some(read_node_name(&mut self.cursor, NameKind::Anchor)?);
        Ok(true)
    }

    fn read_alias(&mut self, properties: &Properties) -> ParseResult<Node> {
        let position = self.cursor.position + 1;
        let name = read_node_name(&mut self.cursor, NameKind::Alias)?;
        let value = self.anchors.expand(&name).map_err(|reason| self.cursor.fail_at(position, &reason))?;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        if properties.tag.is_some() || properties.anchor.is_some() {
            return Err(self.cursor.fail("alias node should not have any properties"));
        }
        Ok(Node::new(NodeKind::Alias, value))
    }

    // Gives the node its tag's value and records its anchor.
    fn apply_properties(&mut self, properties: Properties, content: Option<Node>) -> ParseResult<Option<Node>> {
        if properties.tag.is_none() && properties.anchor.is_none() {
            return Ok(content);
        }
        let node = self.tagged_node(&properties, content.unwrap_or_else(Node::empty))?;
        if let Some(anchor) = properties.anchor {
            self.anchors.set(anchor, node.value.clone());
        }
        Ok(Some(node))
    }

    fn tagged_node(&self, properties: &Properties, node: Node) -> ParseResult<Node> {
        let Some(tag) = &properties.tag else {
            return Ok(node);
        };
        let Tag::Named(name) = tag else {
            if matches!(node.kind, NodeKind::Scalar | NodeKind::Empty) {
                let value = JsonValue::String(node.source.clone());
                return Ok(Node { value, ..node });
            }
            return Ok(node);
        };
        let (kind, source) = (node.kind, node.source.clone());
        let value = tagged_value(name, node).map_err(|reason| self.cursor.fail_at(properties.tag_position, &reason))?;
        Ok(Node { kind, value, source })
    }

    pub(super) fn fail_on_tab_indent(&self) -> ParseResult<()> {
        match self.cursor.first_tab_in_line {
            Some(position) => Err(self.cursor.fail_at(position, "tab characters must not be used in indentation")),
            None => Ok(()),
        }
    }
}

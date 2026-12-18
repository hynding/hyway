use std::collections::HashMap;

use super::anchors::Anchors;
use super::block_scalar::read_block_scalar;
use super::cursor::{Cursor, CursorState, ANY_INDENT};
use super::directives::{read_directives, Directives};
use super::double_quoted_scalar::read_double_quoted_scalar;
use super::node::{Node, NodeKind};
use super::node_name::{read_node_name, NameKind};
use super::node_request::{Context, NodeRequest};
use super::plain_scalar::{read_plain_scalar, PlainContext};
use super::properties::{read_properties, Properties, PropertyScan};
use super::resolved_scalar::resolved_scalar;
use super::single_quoted_scalar::read_single_quoted_scalar;
use super::tag::Tag;
use super::tagged_value::tagged_value;
use super::ParseResult;
use crate::data_formats::json::JsonValue;

/// Deepest nesting of collections a document may have.
const MAX_YAML_DEPTH: usize = 100;
const DOCUMENT_MARKER_LENGTH: usize = 3;

struct ContentRequest {
    property_start: Option<CursorState>,
    flow_indent: i64,
    block_indent: i64,
    context: Context,
    can_use_block_collections: bool,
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
        Ok(Parser {
            cursor: Cursor::new(source)?,
            anchors: Anchors::default(),
            handles: HashMap::new(),
            depth: 0,
        })
    }

    /// The value of the stream's only document; fails when it has none or more than one.
    pub fn read_single_document(mut self) -> ParseResult<JsonValue> {
        let mut documents = self.read_documents()?.into_iter();
        let Some((value, _)) = documents.next() else {
            return Err(self
                .cursor
                .fail_at(0, "expected a document, but the input is empty"));
        };
        if let Some((_, position)) = documents.next() {
            return Err(self.cursor.fail_at(
                position,
                "expected a single document in the stream, but found more",
            ));
        }
        Ok(value)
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
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        let position = self.cursor.position;
        let has_start_marker = self.read_document_start(&directives)?;
        self.handles = directives.handles;
        let parent_indent = self.cursor.line_indent - 1;
        let node = self.compose(&NodeRequest::in_place(parent_indent, Context::BlockOut))?;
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
            return Err(self
                .cursor
                .fail("end of the stream or a document separator is expected"));
        }
        Ok(document)
    }

    // Skips a `---` start marker and reports whether there was one; directives need one.
    fn read_document_start(&mut self, directives: &Directives) -> ParseResult<bool> {
        let has_start_marker = self.cursor.line_indent == 0
            && self.cursor.peek() == '-'
            && self.cursor.is_at_document_separator();
        if has_start_marker {
            self.cursor.position += DOCUMENT_MARKER_LENGTH;
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
        } else if directives.count > 0 {
            return Err(self.cursor.fail("directives end mark is expected"));
        }
        Ok(has_start_marker)
    }

    fn skip_document_end(&mut self) -> ParseResult<()> {
        if self.cursor.peek() != '.' {
            return Ok(());
        }
        self.cursor.position += DOCUMENT_MARKER_LENGTH;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        Ok(())
    }

    pub(super) fn compose(&mut self, request: &NodeRequest) -> ParseResult<Option<Node>> {
        if self.depth >= MAX_YAML_DEPTH {
            return Err(self
                .cursor
                .fail(&format!("nesting exceeded maxDepth ({MAX_YAML_DEPTH})")));
        }
        self.depth += 1;
        let node = self.compose_within_depth(request);
        self.depth -= 1;
        node
    }

    fn compose_within_depth(&mut self, request: &NodeRequest) -> ParseResult<Option<Node>> {
        let mut scan = read_properties(&mut self.cursor, &self.handles, request)?;
        let content = self.read_node_content(&mut scan, request)?;
        self.apply_properties(scan.properties, content)
    }

    fn read_node_content(
        &mut self,
        scan: &mut PropertyScan,
        request: &NodeRequest,
    ) -> ParseResult<Option<Node>> {
        let can_use_block_collections =
            scan.can_use_block_collections && (scan.is_at_new_line || request.can_be_compact);
        let block_indent = i64::try_from(self.cursor.position - self.cursor.line_start)
            .expect("a line is shorter than i64::MAX");
        if scan.indent_status == 1 {
            let flow_indent = if request.context.is_block() {
                request.parent_indent + 1
            } else {
                request.parent_indent
            };
            let content_request = ContentRequest {
                property_start: scan.property_start,
                flow_indent,
                block_indent,
                context: request.context,
                can_use_block_collections,
            };
            return self.read_content(&content_request, &mut scan.properties);
        }
        let is_sequence_at_same_indent = scan.indent_status == 0
            && request.context == Context::BlockOut
            && can_use_block_collections;
        if is_sequence_at_same_indent {
            return self.read_block_sequence(block_indent);
        }
        Ok(None)
    }

    fn read_content(
        &mut self,
        request: &ContentRequest,
        properties: &mut Properties,
    ) -> ParseResult<Option<Node>> {
        if let Some(collection) = self.read_collection(request)? {
            return Ok(Some(collection));
        }
        if let Some(mapping) = self.read_mapping_from_properties(request, properties)? {
            return Ok(Some(mapping));
        }
        self.read_scalar(request, properties)
    }

    fn read_collection(&mut self, request: &ContentRequest) -> ParseResult<Option<Node>> {
        if request.can_use_block_collections {
            if let Some(sequence) = self.read_block_sequence(request.block_indent)? {
                return Ok(Some(sequence));
            }
            if let Some(mapping) =
                self.read_block_mapping(request.block_indent, request.flow_indent)?
            {
                return Ok(Some(mapping));
            }
        }
        self.read_flow_collection(request.flow_indent)
    }

    // `&anchor key: value` on one line: the properties belong to the mapping's first key.
    fn read_mapping_from_properties(
        &mut self,
        request: &ContentRequest,
        properties: &mut Properties,
    ) -> ParseResult<Option<Node>> {
        let ch = self.cursor.peek();
        let can_start_mapping = request.context.is_block()
            && !request.can_use_block_collections
            && ch != '|'
            && ch != '>';
        let Some(property_start) = request.property_start.filter(|_| can_start_mapping) else {
            return Ok(None);
        };
        let mapping = self.read_block_mapping_from_property(property_start, request.flow_indent)?;
        if mapping.is_some() {
            properties.tag = None;
            properties.anchor = None;
        }
        Ok(mapping)
    }

    fn read_scalar(
        &mut self,
        request: &ContentRequest,
        properties: &Properties,
    ) -> ParseResult<Option<Node>> {
        if let Some(text) = self.read_quoted(request)? {
            return Ok(Some(Node::scalar(JsonValue::String(text.clone()), text)));
        }
        if self.cursor.peek() == '*' {
            return self.read_alias(properties).map(Some);
        }
        let plain_context = if request.context == Context::FlowIn {
            PlainContext::Flow
        } else {
            PlainContext::Block
        };
        let Some(plain) = read_plain_scalar(&mut self.cursor, request.flow_indent, plain_context)?
        else {
            return Ok(None);
        };
        let value = if properties.tag.is_none() {
            resolved_scalar(&plain)
        } else {
            JsonValue::String(plain.clone())
        };
        Ok(Some(Node::scalar(value, plain)))
    }

    fn read_quoted(&mut self, request: &ContentRequest) -> ParseResult<Option<String>> {
        if request.context.is_block() {
            if let Some(text) = read_block_scalar(&mut self.cursor, request.flow_indent)? {
                return Ok(Some(text));
            }
        }
        if let Some(text) = read_single_quoted_scalar(&mut self.cursor, request.flow_indent)? {
            return Ok(Some(text));
        }
        read_double_quoted_scalar(&mut self.cursor, request.flow_indent)
    }

    fn read_alias(&mut self, properties: &Properties) -> ParseResult<Node> {
        if properties.tag.is_some() || properties.anchor.is_some() {
            return Err(self
                .cursor
                .fail("alias node should not have any properties"));
        }
        let position = self.cursor.position + 1;
        let name = read_node_name(&mut self.cursor, NameKind::Alias)?;
        let value = self
            .anchors
            .expand(&name)
            .map_err(|reason| self.cursor.fail_at(position, &reason))?;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        Ok(Node::new(NodeKind::Alias, value))
    }

    // Gives the node its tag's value and records its anchor.
    fn apply_properties(
        &mut self,
        properties: Properties,
        content: Option<Node>,
    ) -> ParseResult<Option<Node>> {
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
        let value = tagged_value(name, node)
            .map_err(|reason| self.cursor.fail_at(properties.tag_position, &reason))?;
        Ok(Node {
            kind,
            value,
            source,
        })
    }

    pub(super) fn fail_on_tab_indent(&self) -> ParseResult<()> {
        match self.cursor.first_tab_in_line {
            Some(position) => Err(self
                .cursor
                .fail_at(position, "tab characters must not be used in indentation")),
            None => Ok(()),
        }
    }
}

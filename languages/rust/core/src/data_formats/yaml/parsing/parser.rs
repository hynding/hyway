use std::collections::{HashMap, HashSet};

use super::block_scalar::read_block_scalar;
use super::characters::{is_white_space, is_white_space_or_line_break};
use super::cursor::{Cursor, CursorState, ANY_INDENT, END};
use super::directives::read_directives;
use super::double_quoted_scalar::read_double_quoted_scalar;
use super::node_name::{read_node_name, NameKind};
use super::plain_scalar::{read_plain_scalar, PlainContext};
use super::resolved_scalar::resolved_scalar;
use super::single_quoted_scalar::read_single_quoted_scalar;
use super::tag::{read_tag, Tag};
use super::tagged_value::{tagged_value, NodeKind};
use super::ParseResult;
use crate::data_formats::json::{insert_object_entry, number_text, JsonValue};

/// Deepest nesting of collections a document may have.
const MAX_YAML_DEPTH: usize = 100;
const DOCUMENT_MARKER_LENGTH: usize = 3;

/// Where a node sits: inside or outside a flow collection, as a block sequence entry or elsewhere in a block.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Context {
    FlowIn,
    FlowOut,
    BlockIn,
    BlockOut,
}

/// Which flow collection an entry belongs to: in a mapping the `:` may follow its key on a later line.
#[derive(Clone, Copy, PartialEq, Eq)]
enum FlowCollection {
    Mapping,
    Sequence,
}

/// A node's value with what it was read as; `source` is a scalar's text before its type was resolved.
struct Node {
    kind: NodeKind,
    value: JsonValue,
    source: String,
}

impl Node {
    fn new(kind: NodeKind, value: JsonValue) -> Node {
        Node { kind, value, source: String::new() }
    }

    fn empty() -> Node {
        Node::new(NodeKind::Empty, JsonValue::Null)
    }
}

struct Properties {
    tag: Option<Tag>,
    tag_position: usize,
    anchor: Option<String>,
}

struct ComposeOptions {
    allow_to_seek: bool,
    allow_compact: bool,
}

struct ContentRequest {
    property_start: Option<CursorState>,
    flow_indent: i64,
    block_indent: i64,
    context: Context,
    allow_block_styles: bool,
    allow_block_collections: bool,
}

struct FlowEntry {
    key: JsonValue,
    value: JsonValue,
    key_position: usize,
    is_pair: bool,
}

/// An object under construction, with its keys for spotting duplicates.
#[derive(Default)]
struct Mapping {
    entries: Vec<(String, JsonValue)>,
    keys: HashSet<String>,
}

impl Mapping {
    fn into_value(self) -> JsonValue {
        JsonValue::Object(self.entries)
    }
}

/// Reads every document of a YAML stream into JSON values.
pub(in crate::data_formats::yaml) struct Parser {
    cursor: Cursor,
    anchors: HashMap<String, JsonValue>,
    handles: HashMap<String, String>,
    depth: usize,
}

impl Parser {
    pub fn new(source: &str) -> ParseResult<Parser> {
        Ok(Parser { cursor: Cursor::new(source)?, anchors: HashMap::new(), handles: HashMap::new(), depth: 0 })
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
        self.anchors = HashMap::new();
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
        let node = self.compose(parent_indent, Context::BlockOut, &ComposeOptions { allow_to_seek: false, allow_compact: true })?;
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

    fn compose(&mut self, parent_indent: i64, context: Context, options: &ComposeOptions) -> ParseResult<Option<Node>> {
        if self.depth >= MAX_YAML_DEPTH {
            return Err(self.cursor.fail(&format!("nesting exceeded maxDepth ({MAX_YAML_DEPTH})")));
        }
        self.depth += 1;
        let node = self.compose_within_depth(parent_indent, context, options);
        self.depth -= 1;
        node
    }

    fn compose_within_depth(&mut self, parent_indent: i64, context: Context, options: &ComposeOptions) -> ParseResult<Option<Node>> {
        let mut properties = Properties { tag: None, tag_position: self.cursor.position, anchor: None };
        let allow_block_styles = matches!(context, Context::BlockOut | Context::BlockIn);
        let mut allow_block_collections = allow_block_styles;
        let mut indent_status = 1;
        let mut at_new_line = false;
        let mut property_start: Option<CursorState> = None;
        if options.allow_to_seek && self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
            at_new_line = true;
            indent_status = (self.cursor.line_indent - parent_indent).signum();
        }
        if indent_status == 1 {
            loop {
                let ch = self.cursor.peek();
                let before = self.cursor.save();
                if at_new_line && ((ch == '!' && properties.tag.is_some()) || (ch == '&' && properties.anchor.is_some())) {
                    break;
                }
                if !self.read_property(&mut properties)? {
                    break;
                }
                property_start.get_or_insert(before);
                if self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
                    at_new_line = true;
                    allow_block_collections = allow_block_styles;
                    indent_status = (self.cursor.line_indent - parent_indent).signum();
                } else {
                    allow_block_collections = false;
                }
            }
        }
        if allow_block_collections {
            allow_block_collections = at_new_line || options.allow_compact;
        }
        let mut content = None;
        if indent_status == 1 || context == Context::BlockOut {
            let flow_indent = if matches!(context, Context::FlowIn | Context::FlowOut) { parent_indent } else { parent_indent + 1 };
            let block_indent = (self.cursor.position - self.cursor.line_start) as i64;
            if indent_status == 1 {
                let request = ContentRequest { property_start, flow_indent, block_indent, context, allow_block_styles, allow_block_collections };
                content = self.read_content(&request, &mut properties)?;
            } else if indent_status == 0 && allow_block_collections {
                content = self.read_block_sequence(block_indent)?;
            }
        }
        self.apply_properties(properties, content)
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
            return Ok(Some(Node { kind: NodeKind::Scalar, value: JsonValue::String(text.clone()), source: text }));
        }
        if self.cursor.peek() == '*' {
            return self.read_alias(properties).map(Some);
        }
        let plain_context = if request.context == Context::FlowIn { PlainContext::Flow } else { PlainContext::Block };
        let Some(plain) = read_plain_scalar(&mut self.cursor, request.flow_indent, plain_context)? else {
            return Ok(None);
        };
        let value = if properties.tag.is_none() { resolved_scalar(&plain) } else { JsonValue::String(plain.clone()) };
        Ok(Some(Node { kind: NodeKind::Scalar, value, source: plain }))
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
        let Some(value) = self.anchors.get(&name).cloned() else {
            return Err(self.cursor.fail_at(position, &format!("unidentified alias \"{name}\"")));
        };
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
            self.anchors.insert(anchor, node.value.clone());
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
        let value = tagged_value(name, node.kind, node.value, &node.source).map_err(|reason| self.cursor.fail_at(properties.tag_position, &reason))?;
        Ok(Node { kind: node.kind, value, source: node.source })
    }

    fn read_block_sequence(&mut self, node_indent: i64) -> ParseResult<Option<Node>> {
        if self.cursor.first_tab_in_line.is_some() {
            return Ok(None);
        }
        let mut items = Vec::new();
        let mut is_detected = false;
        let mut ch = self.cursor.peek();
        while ch != END {
            self.fail_on_tab_indent()?;
            if ch != '-' || !is_white_space_or_line_break(self.cursor.peek_ahead(1)) {
                break;
            }
            is_detected = true;
            self.cursor.advance();
            if self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 && self.cursor.line_indent <= node_indent {
                items.push(JsonValue::Null);
                ch = self.cursor.peek();
                continue;
            }
            let line = self.cursor.line;
            let item = self.compose(node_indent, Context::BlockIn, &ComposeOptions { allow_to_seek: false, allow_compact: true })?;
            items.push(item.map_or(JsonValue::Null, |node| node.value));
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
            ch = self.cursor.peek();
            if (self.cursor.line == line || self.cursor.line_indent > node_indent) && ch != END {
                return Err(self.cursor.fail("bad indentation of a sequence entry"));
            }
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        Ok(is_detected.then(|| Node::new(NodeKind::Sequence, JsonValue::Array(items))))
    }

    fn fail_on_tab_indent(&self) -> ParseResult<()> {
        match self.cursor.first_tab_in_line {
            Some(position) => Err(self.cursor.fail_at(position, "tab characters must not be used in indentation")),
            None => Ok(()),
        }
    }

    fn read_block_mapping(&mut self, node_indent: i64, flow_indent: i64) -> ParseResult<Option<Node>> {
        if self.cursor.first_tab_in_line.is_some() {
            return Ok(None);
        }
        let mut mapping = Mapping::default();
        let mut key = JsonValue::Null;
        let mut key_position = self.cursor.position;
        let mut at_explicit_key = false;
        let mut is_detected = false;
        let mut allow_compact;
        let mut ch = self.cursor.peek();
        while ch != END {
            if !at_explicit_key {
                self.fail_on_tab_indent()?;
            }
            let following = self.cursor.peek_ahead(1);
            let line = self.cursor.line;
            if (ch == '?' || ch == ':') && is_white_space_or_line_break(following) {
                if ch == '?' {
                    if at_explicit_key {
                        self.set_mapping_entry(&mut mapping, std::mem::replace(&mut key, JsonValue::Null), JsonValue::Null, key_position)?;
                    }
                    key = JsonValue::Null;
                    key_position = self.cursor.position;
                    at_explicit_key = true;
                } else if !at_explicit_key {
                    // A `:` with no key before it maps a null key, as in js-yaml 5.
                    key = JsonValue::Null;
                    key_position = self.cursor.position;
                }
                if ch == ':' {
                    at_explicit_key = false;
                }
                is_detected = true;
                allow_compact = true;
                self.cursor.position += 1;
                ch = following;
            } else {
                key_position = self.cursor.position;
                let Some(key_node) = self.compose(flow_indent, Context::FlowOut, &ComposeOptions { allow_to_seek: false, allow_compact: true })? else {
                    break;
                };
                if self.cursor.line != line {
                    if is_detected {
                        return Err(self.cursor.fail("can not read a block mapping entry; a multiline key may not be an implicit key"));
                    }
                    return Ok(Some(key_node));
                }
                ch = self.cursor.peek();
                while is_white_space(ch) {
                    ch = self.cursor.advance();
                }
                if ch != ':' {
                    if is_detected {
                        return Err(self.cursor.fail("can not read an implicit mapping pair; a colon is missed"));
                    }
                    return Ok(Some(key_node));
                }
                ch = self.cursor.advance();
                if !is_white_space_or_line_break(ch) {
                    return Err(self.cursor.fail("a whitespace character is expected after the key-value separator within a block mapping"));
                }
                if at_explicit_key {
                    self.set_mapping_entry(&mut mapping, std::mem::replace(&mut key, JsonValue::Null), JsonValue::Null, key_position)?;
                }
                is_detected = true;
                at_explicit_key = false;
                allow_compact = false;
                key = key_node.value;
            }
            if self.cursor.line == line || self.cursor.line_indent > node_indent {
                let value_node = self.compose(node_indent, Context::BlockOut, &ComposeOptions { allow_to_seek: true, allow_compact })?;
                if at_explicit_key {
                    if let Some(node) = value_node {
                        key = node.value;
                    }
                } else {
                    let value = value_node.map_or(JsonValue::Null, |node| node.value);
                    self.set_mapping_entry(&mut mapping, std::mem::replace(&mut key, JsonValue::Null), value, key_position)?;
                }
                self.cursor.skip_space_and_comments(ANY_INDENT)?;
                ch = self.cursor.peek();
            }
            if (self.cursor.line == line || self.cursor.line_indent > node_indent) && ch != END {
                return Err(self.cursor.fail("bad indentation of a mapping entry"));
            }
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        if at_explicit_key {
            self.set_mapping_entry(&mut mapping, key, JsonValue::Null, key_position)?;
        }
        Ok(is_detected.then(|| Node::new(NodeKind::Mapping, mapping.into_value())))
    }

    // `&anchor key: value` puts the properties on the key, so read again from them as a mapping.
    fn read_block_mapping_from_property(&mut self, property_start: CursorState, flow_indent: i64, properties: &mut Properties) -> ParseResult<Option<Node>> {
        let fallback = self.cursor.save();
        let anchors = self.anchors.clone();
        self.cursor.restore(property_start);
        let node_indent = (property_start.position - property_start.line_start) as i64;
        let mapping = self.read_block_mapping(node_indent, flow_indent)?;
        if let Some(node) = mapping.filter(|node| node.kind == NodeKind::Mapping) {
            properties.tag = None;
            properties.anchor = None;
            return Ok(Some(node));
        }
        self.anchors = anchors;
        self.cursor.restore(fallback);
        Ok(None)
    }

    fn read_flow_collection(&mut self, node_indent: i64) -> ParseResult<Option<Node>> {
        let (collection, terminator) = match self.cursor.peek() {
            '[' => (FlowCollection::Sequence, ']'),
            '{' => (FlowCollection::Mapping, '}'),
            _ => return Ok(None),
        };
        let mut mapping = Mapping::default();
        let mut items = Vec::new();
        let mut read_next = true;
        let mut ch = self.cursor.advance();
        while ch != END {
            self.cursor.skip_space_and_comments(node_indent)?;
            ch = self.cursor.peek();
            if ch == terminator {
                self.cursor.advance();
                return Ok(Some(match collection {
                    FlowCollection::Mapping => Node::new(NodeKind::Mapping, mapping.into_value()),
                    FlowCollection::Sequence => Node::new(NodeKind::Sequence, JsonValue::Array(items)),
                }));
            }
            if !read_next {
                return Err(self.cursor.fail("missed comma between flow collection entries"));
            }
            if ch == ',' {
                return Err(self.cursor.fail("expected the node content, but found ','"));
            }
            let entry = self.read_flow_entry(node_indent, collection)?;
            if collection == FlowCollection::Mapping {
                self.set_mapping_entry(&mut mapping, entry.key, entry.value, entry.key_position)?;
            } else if entry.is_pair {
                let mut pair = Mapping::default();
                self.set_mapping_entry(&mut pair, entry.key, entry.value, entry.key_position)?;
                items.push(pair.into_value());
            } else {
                items.push(entry.key);
            }
            self.cursor.skip_space_and_comments(node_indent)?;
            ch = self.cursor.peek();
            read_next = ch == ',';
            if read_next {
                ch = self.cursor.advance();
            }
        }
        Err(self.cursor.fail("unexpected end of the stream within a flow collection"))
    }

    fn read_flow_entry(&mut self, node_indent: i64, collection: FlowCollection) -> ParseResult<FlowEntry> {
        let mut is_explicit_pair = false;
        if self.cursor.peek() == '?' && is_white_space_or_line_break(self.cursor.peek_ahead(1)) {
            is_explicit_pair = true;
            self.cursor.advance();
            self.cursor.skip_space_and_comments(node_indent)?;
        }
        let line = self.cursor.line;
        let key_position = self.cursor.position;
        let flow_options = ComposeOptions { allow_to_seek: false, allow_compact: true };
        let key = self.compose(node_indent, Context::FlowIn, &flow_options)?.map_or(JsonValue::Null, |node| node.value);
        self.cursor.skip_space_and_comments(node_indent)?;
        let is_on_other_line = !is_explicit_pair && collection == FlowCollection::Sequence && self.cursor.line != line;
        if is_on_other_line || self.cursor.peek() != ':' {
            return Ok(FlowEntry { key, value: JsonValue::Null, key_position, is_pair: is_explicit_pair });
        }
        self.cursor.advance();
        self.cursor.skip_space_and_comments(node_indent)?;
        let value = self.compose(node_indent, Context::FlowIn, &flow_options)?.map_or(JsonValue::Null, |node| node.value);
        Ok(FlowEntry { key, value, key_position, is_pair: true })
    }

    /// Adds `key: value`. Scalar keys become strings the way JavaScript converts them
    /// (`1` to "1", `null` to "null"); collection keys and repeated keys fail at `key_position`.
    fn set_mapping_entry(&self, mapping: &mut Mapping, key: JsonValue, value: JsonValue, key_position: usize) -> ParseResult<()> {
        let key = match key {
            JsonValue::Null => "null".to_string(),
            JsonValue::Bool(flag) => flag.to_string(),
            JsonValue::Number(number) => number_text(number),
            JsonValue::String(text) => text,
            JsonValue::Array(_) | JsonValue::Object(_) => {
                return Err(self.cursor.fail_at(key_position, "object-based map does not support complex keys"));
            }
        };
        if !mapping.keys.insert(key.clone()) {
            return Err(self.cursor.fail_at(key_position, "duplicated mapping key"));
        }
        insert_object_entry(&mut mapping.entries, key, value);
        Ok(())
    }
}

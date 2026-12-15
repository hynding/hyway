//! Flow sequences (`[a, b]`) and flow mappings (`{a: 1}`).

use super::characters::is_white_space_or_line_break;
use super::cursor::END;
use super::mapping::{Mapping, MappingEntry};
use super::node::{Node, NodeKind};
use super::parser::{Context, Parser, IN_PLACE};
use super::ParseResult;
use crate::data_formats::json::JsonValue;

/// Which flow collection an entry belongs to: in a mapping the `:` may follow its key on a later line.
#[derive(Clone, Copy, PartialEq, Eq)]
enum FlowCollection {
    Mapping,
    Sequence,
}

/// One entry of a flow collection; `is_pair` when it is `key: value` or `? key`.
struct FlowEntry {
    entry: MappingEntry,
    is_pair: bool,
}

/// A flow collection's entries so far.
enum FlowContent {
    Mapping(Mapping),
    Sequence(Vec<JsonValue>),
}

impl Parser {
    pub(super) fn read_flow_collection(&mut self, node_indent: i64) -> ParseResult<Option<Node>> {
        let (mut content, terminator) = match self.cursor.peek() {
            '[' => (FlowContent::Sequence(Vec::new()), ']'),
            '{' => (FlowContent::Mapping(Mapping::default()), '}'),
            _ => return Ok(None),
        };
        let mut read_next = true;
        self.cursor.advance();
        while self.cursor.peek() != END {
            self.cursor.skip_space_and_comments(node_indent)?;
            let ch = self.cursor.peek();
            if ch == terminator {
                self.cursor.advance();
                return Ok(Some(match content {
                    FlowContent::Mapping(mapping) => Node::new(NodeKind::Mapping, mapping.into_value()),
                    FlowContent::Sequence(items) => Node::new(NodeKind::Sequence, JsonValue::Array(items)),
                }));
            }
            if !read_next {
                return Err(self.cursor.fail("missed comma between flow collection entries"));
            }
            if ch == ',' {
                return Err(self.cursor.fail("expected the node content, but found ','"));
            }
            self.read_flow_entry_into(&mut content, node_indent)?;
            self.cursor.skip_space_and_comments(node_indent)?;
            read_next = self.cursor.peek() == ',';
            if read_next {
                self.cursor.advance();
            }
        }
        Err(self.cursor.fail("unexpected end of the stream within a flow collection"))
    }

    // A pair in a flow sequence becomes a mapping with one entry.
    fn read_flow_entry_into(&mut self, content: &mut FlowContent, node_indent: i64) -> ParseResult<()> {
        match content {
            FlowContent::Mapping(mapping) => {
                let flow_entry = self.read_flow_entry(node_indent, FlowCollection::Mapping)?;
                mapping.insert(flow_entry.entry, &self.cursor)
            }
            FlowContent::Sequence(items) => {
                let flow_entry = self.read_flow_entry(node_indent, FlowCollection::Sequence)?;
                if !flow_entry.is_pair {
                    items.push(flow_entry.entry.key);
                    return Ok(());
                }
                let mut pair = Mapping::default();
                pair.insert(flow_entry.entry, &self.cursor)?;
                items.push(pair.into_value());
                Ok(())
            }
        }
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
        let key = self.compose(node_indent, Context::FlowIn, &IN_PLACE)?.map_or(JsonValue::Null, |node| node.value);
        self.cursor.skip_space_and_comments(node_indent)?;
        let is_on_other_line = !is_explicit_pair && collection == FlowCollection::Sequence && self.cursor.line != line;
        if is_on_other_line || self.cursor.peek() != ':' {
            let entry = MappingEntry { key, value: JsonValue::Null, key_position };
            return Ok(FlowEntry { entry, is_pair: is_explicit_pair });
        }
        self.cursor.advance();
        self.cursor.skip_space_and_comments(node_indent)?;
        let value = self.compose(node_indent, Context::FlowIn, &IN_PLACE)?.map_or(JsonValue::Null, |node| node.value);
        Ok(FlowEntry { entry: MappingEntry { key, value, key_position }, is_pair: true })
    }
}

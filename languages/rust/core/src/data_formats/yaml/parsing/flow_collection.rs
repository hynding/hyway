//! Flow sequences (`[a, b]`) and flow mappings (`{a: 1}`).

use super::characters::is_white_space_or_line_break;
use super::cursor::END;
use super::mapping::{Mapping, MappingEntry};
use super::node::{Node, NodeKind};
use super::node_request::{Context, NodeRequest};
use super::parser::Parser;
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

impl FlowContent {
    fn into_node(self) -> Node {
        match self {
            FlowContent::Mapping(mapping) => Node::new(NodeKind::Mapping, mapping.into_value()),
            FlowContent::Sequence(items) => Node::new(NodeKind::Sequence, JsonValue::Array(items)),
        }
    }
}

impl Parser {
    pub(super) fn read_flow_collection(&mut self, node_indent: i64) -> ParseResult<Option<Node>> {
        let (mut content, terminator) = match self.cursor.peek() {
            '[' => (FlowContent::Sequence(Vec::new()), ']'),
            '{' => (FlowContent::Mapping(Mapping::default()), '}'),
            _ => return Ok(None),
        };
        let mut is_entry_expected = true;
        self.cursor.advance();
        while self.cursor.peek() != END {
            self.cursor.skip_space_and_comments(node_indent)?;
            let ch = self.cursor.peek();
            if ch == terminator {
                self.cursor.advance();
                return Ok(Some(content.into_node()));
            }
            if !is_entry_expected {
                return Err(self
                    .cursor
                    .fail("missed comma between flow collection entries"));
            }
            if ch == ',' {
                return Err(self.cursor.fail("expected the node content, but found ','"));
            }
            self.read_flow_entry_into(&mut content, node_indent)?;
            self.cursor.skip_space_and_comments(node_indent)?;
            is_entry_expected = self.cursor.peek() == ',';
            if is_entry_expected {
                self.cursor.advance();
            }
        }
        Err(self
            .cursor
            .fail("unexpected end of the stream within a flow collection"))
    }

    // A pair in a flow sequence becomes a mapping with one entry.
    fn read_flow_entry_into(
        &mut self,
        content: &mut FlowContent,
        node_indent: i64,
    ) -> ParseResult<()> {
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

    fn read_flow_entry(
        &mut self,
        node_indent: i64,
        collection: FlowCollection,
    ) -> ParseResult<FlowEntry> {
        let is_explicit_pair = self.read_explicit_key_indicator(node_indent)?;
        let line = self.cursor.line;
        let key_position = self.cursor.position;
        let key = self.compose_flow_value(node_indent)?;
        self.cursor.skip_space_and_comments(node_indent)?;
        let is_on_other_line =
            !is_explicit_pair && collection == FlowCollection::Sequence && self.cursor.line != line;
        if is_on_other_line || self.cursor.peek() != ':' {
            let entry = MappingEntry {
                key,
                value: JsonValue::Null,
                key_position,
            };
            return Ok(FlowEntry {
                entry,
                is_pair: is_explicit_pair,
            });
        }
        self.cursor.advance();
        self.cursor.skip_space_and_comments(node_indent)?;
        let value = self.compose_flow_value(node_indent)?;
        Ok(FlowEntry {
            entry: MappingEntry {
                key,
                value,
                key_position,
            },
            is_pair: true,
        })
    }

    // Skips a `? ` explicit key indicator and reports whether there was one.
    fn read_explicit_key_indicator(&mut self, node_indent: i64) -> ParseResult<bool> {
        if self.cursor.peek() != '?' || !is_white_space_or_line_break(self.cursor.peek_ahead(1)) {
            return Ok(false);
        }
        self.cursor.advance();
        self.cursor.skip_space_and_comments(node_indent)?;
        Ok(true)
    }

    fn compose_flow_value(&mut self, node_indent: i64) -> ParseResult<JsonValue> {
        let node = self.compose(&NodeRequest::in_place(node_indent, Context::FlowIn))?;
        Ok(node.map_or(JsonValue::Null, |node| node.value))
    }
}

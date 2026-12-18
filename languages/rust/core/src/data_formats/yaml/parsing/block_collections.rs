//! Block sequences (`- item`) and block mappings (`key: value`, `? key`).

use super::characters::{is_white_space, is_white_space_or_line_break};
use super::cursor::{CursorState, ANY_INDENT, END};
use super::mapping::{Mapping, MappingEntry};
use super::node::{Node, NodeKind};
use super::node_request::{Context, NodeRequest};
use super::parser::Parser;
use super::ParseResult;
use crate::data_formats::json::JsonValue;

/// What a block mapping read last, which decides whether the next value may be compact.
#[derive(Clone, Copy, PartialEq, Eq)]
enum LastRead {
    /// Nothing yet: no mapping has been detected.
    Nothing,
    /// A `?` or `:` indicator, after which a compact collection may follow.
    Indicator,
    /// An implicit `key:`.
    ImplicitKey,
}

/// A block mapping being read: its entries so far and the key waiting for a value.
struct BlockMapping {
    mapping: Mapping,
    node_indent: i64,
    flow_indent: i64,
    key: JsonValue,
    key_position: usize,
    /// Whether the pending key came after `?`, so its value may follow on a `:` line.
    is_at_explicit_key: bool,
    last_read: LastRead,
}

/// How reading an entry's key went.
enum EntryKey {
    /// The key and its `:`, or a `?` or `:` indicator, were read.
    Read,
    /// There is no node here, so the mapping ends.
    Missing,
    /// The node is not a key, so the content is that node rather than a mapping.
    NotAKey(Node),
}

impl Parser {
    pub(super) fn read_block_sequence(&mut self, node_indent: i64) -> ParseResult<Option<Node>> {
        if self.cursor.first_tab_in_line.is_some() {
            return Ok(None);
        }
        let mut items = Vec::new();
        while self.cursor.peek() != END {
            self.fail_on_tab_indent()?;
            if self.cursor.peek() != '-' || !is_white_space_or_line_break(self.cursor.peek_ahead(1))
            {
                break;
            }
            self.cursor.advance();
            // An item on a line no deeper than the sequence is null; js-yaml then reads on
            // without checking the indentation.
            if self.cursor.skip_space_and_comments(ANY_INDENT)? > 0
                && self.cursor.line_indent <= node_indent
            {
                items.push(JsonValue::Null);
                continue;
            }
            items.push(self.read_sequence_item(node_indent)?);
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        let is_detected = !items.is_empty();
        Ok(is_detected.then(|| Node::new(NodeKind::Sequence, JsonValue::Array(items))))
    }

    fn read_sequence_item(&mut self, node_indent: i64) -> ParseResult<JsonValue> {
        let line = self.cursor.line;
        let item = self.compose(&NodeRequest::in_place(node_indent, Context::BlockIn))?;
        self.cursor.skip_space_and_comments(ANY_INDENT)?;
        if (self.cursor.line == line || self.cursor.line_indent > node_indent)
            && self.cursor.peek() != END
        {
            return Err(self.cursor.fail("bad indentation of a sequence entry"));
        }
        Ok(item.map_or(JsonValue::Null, |node| node.value))
    }

    pub(super) fn read_block_mapping(
        &mut self,
        node_indent: i64,
        flow_indent: i64,
    ) -> ParseResult<Option<Node>> {
        if self.cursor.first_tab_in_line.is_some() {
            return Ok(None);
        }
        let mut state = BlockMapping {
            mapping: Mapping::default(),
            node_indent,
            flow_indent,
            key: JsonValue::Null,
            key_position: self.cursor.position,
            is_at_explicit_key: false,
            last_read: LastRead::Nothing,
        };
        while self.cursor.peek() != END {
            if !state.is_at_explicit_key {
                self.fail_on_tab_indent()?;
            }
            let line = self.cursor.line;
            match self.read_entry_key(&mut state, line)? {
                EntryKey::Read => {}
                EntryKey::Missing => break,
                EntryKey::NotAKey(node) => return Ok(Some(node)),
            }
            self.read_mapping_value(&mut state, line)?;
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        if state.is_at_explicit_key {
            self.flush_key(&mut state, JsonValue::Null)?;
        }
        let is_detected = state.last_read != LastRead::Nothing;
        Ok(is_detected.then(|| Node::new(NodeKind::Mapping, state.mapping.into_value())))
    }

    fn read_entry_key(&mut self, state: &mut BlockMapping, line: usize) -> ParseResult<EntryKey> {
        if self.is_at_mapping_indicator() {
            self.read_mapping_indicator(state)?;
            return Ok(EntryKey::Read);
        }
        self.read_implicit_key(state, line)
    }

    fn is_at_mapping_indicator(&self) -> bool {
        matches!(self.cursor.peek(), '?' | ':')
            && is_white_space_or_line_break(self.cursor.peek_ahead(1))
    }

    // `? ` starts an explicit key; `: ` starts the value of the explicit key, or of a null key.
    fn read_mapping_indicator(&mut self, state: &mut BlockMapping) -> ParseResult<()> {
        let is_explicit_key = self.cursor.peek() == '?';
        if is_explicit_key && state.is_at_explicit_key {
            self.flush_key(state, JsonValue::Null)?;
        }
        if is_explicit_key || !state.is_at_explicit_key {
            // A `:` with no key before it maps a null key, as in js-yaml 5.
            state.key = JsonValue::Null;
            state.key_position = self.cursor.position;
        }
        state.is_at_explicit_key = is_explicit_key;
        state.last_read = LastRead::Indicator;
        self.cursor.position += 1;
        Ok(())
    }

    fn read_implicit_key(
        &mut self,
        state: &mut BlockMapping,
        line: usize,
    ) -> ParseResult<EntryKey> {
        let is_detected = state.last_read != LastRead::Nothing;
        // A pending explicit key is reported at the implicit key's position, as in js-yaml.
        state.key_position = self.cursor.position;
        let request = NodeRequest::in_place(state.flow_indent, Context::FlowOut);
        let Some(key_node) = self.compose(&request)? else {
            return Ok(EntryKey::Missing);
        };
        if self.cursor.line != line {
            if is_detected {
                return Err(self.cursor.fail("can not read a block mapping entry; a multiline key may not be an implicit key"));
            }
            return Ok(EntryKey::NotAKey(key_node));
        }
        while is_white_space(self.cursor.peek()) {
            self.cursor.advance();
        }
        if self.cursor.peek() != ':' {
            if is_detected {
                return Err(self
                    .cursor
                    .fail("can not read an implicit mapping pair; a colon is missed"));
            }
            return Ok(EntryKey::NotAKey(key_node));
        }
        if !is_white_space_or_line_break(self.cursor.advance()) {
            return Err(self.cursor.fail("a whitespace character is expected after the key-value separator within a block mapping"));
        }
        if state.is_at_explicit_key {
            self.flush_key(state, JsonValue::Null)?;
        }
        state.key = key_node.value;
        state.is_at_explicit_key = false;
        state.last_read = LastRead::ImplicitKey;
        Ok(EntryKey::Read)
    }

    // Reads the value on the key's line or indented below it: the value of the pending key, or
    // the explicit key itself after `?`.
    fn read_mapping_value(&mut self, state: &mut BlockMapping, line: usize) -> ParseResult<()> {
        let node_indent = state.node_indent;
        if self.cursor.line == line || self.cursor.line_indent > node_indent {
            let request = NodeRequest {
                parent_indent: node_indent,
                context: Context::BlockOut,
                can_seek: true,
                can_be_compact: state.last_read == LastRead::Indicator,
            };
            match self.compose(&request)? {
                Some(node) if state.is_at_explicit_key => state.key = node.value,
                None if state.is_at_explicit_key => {}
                node => self.flush_key(state, node.map_or(JsonValue::Null, |node| node.value))?,
            }
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
        }
        if (self.cursor.line == line || self.cursor.line_indent > node_indent)
            && self.cursor.peek() != END
        {
            return Err(self.cursor.fail("bad indentation of a mapping entry"));
        }
        Ok(())
    }

    // Adds the pending key with `value` and clears it.
    fn flush_key(&self, state: &mut BlockMapping, value: JsonValue) -> ParseResult<()> {
        let key = std::mem::replace(&mut state.key, JsonValue::Null);
        state.mapping.insert(
            MappingEntry {
                key,
                value,
                key_position: state.key_position,
            },
            &self.cursor,
        )
    }

    /// `&anchor key: value` puts the properties on the key, so this reads again from
    /// `property_start` as a mapping. `None`, with the cursor and anchors as they were, when that
    /// is not a mapping.
    pub(super) fn read_block_mapping_from_property(
        &mut self,
        property_start: CursorState,
        flow_indent: i64,
    ) -> ParseResult<Option<Node>> {
        let fallback = self.cursor.save();
        let checkpoint = self.anchors.checkpoint();
        self.cursor.restore(property_start);
        let node_indent = i64::try_from(property_start.position - property_start.line_start)
            .expect("a line is shorter than i64::MAX");
        // An error ends the whole parse, so it needs no roll back.
        let mapping = self.read_block_mapping(node_indent, flow_indent)?;
        if let Some(node) = mapping.filter(|node| node.kind == NodeKind::Mapping) {
            self.anchors.commit();
            return Ok(Some(node));
        }
        self.anchors.roll_back(checkpoint);
        self.cursor.restore(fallback);
        Ok(None)
    }
}

//! Block sequences (`- item`) and block mappings (`key: value`, `? key`).

use super::characters::{is_white_space, is_white_space_or_line_break};
use super::cursor::{CursorState, ANY_INDENT, END};
use super::mapping::{Mapping, MappingEntry};
use super::node::{Node, NodeKind};
use super::parser::{ComposeOptions, Context, Parser, Properties, IN_PLACE};
use super::ParseResult;
use crate::data_formats::json::JsonValue;

/// A block mapping being read: its entries so far and the key waiting for a value.
struct BlockMapping {
    mapping: Mapping,
    key: JsonValue,
    key_position: usize,
    /// Whether the pending key came after `?`, so its value may follow on a `:` line.
    at_explicit_key: bool,
    is_detected: bool,
    allow_compact: bool,
}

/// How reading an implicit `key:` went.
enum ImplicitKey {
    /// The key and its `:` were read.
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
        let mut is_detected = false;
        while self.cursor.peek() != END {
            self.fail_on_tab_indent()?;
            if self.cursor.peek() != '-' || !is_white_space_or_line_break(self.cursor.peek_ahead(1)) {
                break;
            }
            is_detected = true;
            self.cursor.advance();
            if self.cursor.skip_space_and_comments(ANY_INDENT)? > 0 && self.cursor.line_indent <= node_indent {
                items.push(JsonValue::Null);
                continue;
            }
            let line = self.cursor.line;
            let item = self.compose(node_indent, Context::BlockIn, &IN_PLACE)?;
            items.push(item.map_or(JsonValue::Null, |node| node.value));
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
            if (self.cursor.line == line || self.cursor.line_indent > node_indent) && self.cursor.peek() != END {
                return Err(self.cursor.fail("bad indentation of a sequence entry"));
            }
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        Ok(is_detected.then(|| Node::new(NodeKind::Sequence, JsonValue::Array(items))))
    }

    pub(super) fn read_block_mapping(&mut self, node_indent: i64, flow_indent: i64) -> ParseResult<Option<Node>> {
        if self.cursor.first_tab_in_line.is_some() {
            return Ok(None);
        }
        let mut state = BlockMapping {
            mapping: Mapping::default(),
            key: JsonValue::Null,
            key_position: self.cursor.position,
            at_explicit_key: false,
            is_detected: false,
            allow_compact: false,
        };
        while self.cursor.peek() != END {
            if !state.at_explicit_key {
                self.fail_on_tab_indent()?;
            }
            let line = self.cursor.line;
            if self.is_at_mapping_indicator() {
                self.read_mapping_indicator(&mut state)?;
            } else {
                match self.read_implicit_key(&mut state, flow_indent, line)? {
                    ImplicitKey::Read => {}
                    ImplicitKey::Missing => break,
                    ImplicitKey::NotAKey(node) => return Ok(Some(node)),
                }
            }
            self.read_mapping_value(&mut state, node_indent, line)?;
            if self.cursor.line_indent < node_indent {
                break;
            }
        }
        if state.at_explicit_key {
            self.flush_key(&mut state, JsonValue::Null)?;
        }
        Ok(state.is_detected.then(|| Node::new(NodeKind::Mapping, state.mapping.into_value())))
    }

    fn is_at_mapping_indicator(&self) -> bool {
        matches!(self.cursor.peek(), '?' | ':') && is_white_space_or_line_break(self.cursor.peek_ahead(1))
    }

    // `? ` starts an explicit key; `: ` starts the value of the explicit key, or of a null key.
    fn read_mapping_indicator(&mut self, state: &mut BlockMapping) -> ParseResult<()> {
        let is_explicit_key = self.cursor.peek() == '?';
        if is_explicit_key && state.at_explicit_key {
            self.flush_key(state, JsonValue::Null)?;
        }
        if is_explicit_key || !state.at_explicit_key {
            // A `:` with no key before it maps a null key, as in js-yaml 5.
            state.key = JsonValue::Null;
            state.key_position = self.cursor.position;
        }
        state.at_explicit_key = is_explicit_key;
        state.is_detected = true;
        state.allow_compact = true;
        self.cursor.position += 1;
        Ok(())
    }

    fn read_implicit_key(&mut self, state: &mut BlockMapping, flow_indent: i64, line: usize) -> ParseResult<ImplicitKey> {
        // A pending explicit key is reported at the implicit key's position, as in js-yaml.
        state.key_position = self.cursor.position;
        let Some(key_node) = self.compose(flow_indent, Context::FlowOut, &IN_PLACE)? else {
            return Ok(ImplicitKey::Missing);
        };
        if self.cursor.line != line {
            if state.is_detected {
                return Err(self.cursor.fail("can not read a block mapping entry; a multiline key may not be an implicit key"));
            }
            return Ok(ImplicitKey::NotAKey(key_node));
        }
        while is_white_space(self.cursor.peek()) {
            self.cursor.advance();
        }
        if self.cursor.peek() != ':' {
            if state.is_detected {
                return Err(self.cursor.fail("can not read an implicit mapping pair; a colon is missed"));
            }
            return Ok(ImplicitKey::NotAKey(key_node));
        }
        if !is_white_space_or_line_break(self.cursor.advance()) {
            return Err(self.cursor.fail("a whitespace character is expected after the key-value separator within a block mapping"));
        }
        if state.at_explicit_key {
            self.flush_key(state, JsonValue::Null)?;
        }
        state.key = key_node.value;
        state.is_detected = true;
        state.at_explicit_key = false;
        state.allow_compact = false;
        Ok(ImplicitKey::Read)
    }

    // Reads the value on the key's line or indented below it: the value of the pending key, or
    // the explicit key itself after `?`.
    fn read_mapping_value(&mut self, state: &mut BlockMapping, node_indent: i64, line: usize) -> ParseResult<()> {
        if self.cursor.line == line || self.cursor.line_indent > node_indent {
            let options = ComposeOptions { allow_to_seek: true, allow_compact: state.allow_compact };
            let value_node = self.compose(node_indent, Context::BlockOut, &options)?;
            match value_node {
                Some(node) if state.at_explicit_key => state.key = node.value,
                None if state.at_explicit_key => {}
                node => self.flush_key(state, node.map_or(JsonValue::Null, |node| node.value))?,
            }
            self.cursor.skip_space_and_comments(ANY_INDENT)?;
        }
        if (self.cursor.line == line || self.cursor.line_indent > node_indent) && self.cursor.peek() != END {
            return Err(self.cursor.fail("bad indentation of a mapping entry"));
        }
        Ok(())
    }

    // Adds the pending key with `value` and clears it.
    fn flush_key(&self, state: &mut BlockMapping, value: JsonValue) -> ParseResult<()> {
        let key = std::mem::replace(&mut state.key, JsonValue::Null);
        state.mapping.insert(MappingEntry { key, value, key_position: state.key_position }, &self.cursor)
    }

    /// `&anchor key: value` puts the properties on the key, so read again from them as a mapping.
    pub(super) fn read_block_mapping_from_property(&mut self, property_start: CursorState, flow_indent: i64, properties: &mut Properties) -> ParseResult<Option<Node>> {
        let fallback = self.cursor.save();
        let checkpoint = self.anchors.checkpoint();
        self.cursor.restore(property_start);
        let node_indent = (property_start.position - property_start.line_start) as i64;
        // An error ends the whole parse, so it needs no roll back.
        let mapping = self.read_block_mapping(node_indent, flow_indent)?;
        if let Some(node) = mapping.filter(|node| node.kind == NodeKind::Mapping) {
            self.anchors.commit();
            properties.tag = None;
            properties.anchor = None;
            return Ok(Some(node));
        }
        self.anchors.roll_back(checkpoint);
        self.cursor.restore(fallback);
        Ok(None)
    }
}

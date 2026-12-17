//! A node's tag and anchor, read before its content.

use std::collections::HashMap;

use super::cursor::{Cursor, CursorState, ANY_INDENT};
use super::node_name::{read_node_name, NameKind};
use super::node_request::NodeRequest;
use super::tag::{read_tag, Tag};
use super::ParseResult;

/// A node's tag and anchor, read before its content.
pub(super) struct Properties {
    pub tag: Option<Tag>,
    pub tag_position: usize,
    pub anchor: Option<String>,
}

/// What reading a node's properties found out about where its content starts.
pub(super) struct PropertyScan {
    pub properties: Properties,
    pub property_start: Option<CursorState>,
    /// The sign of the content's indentation against its parent's: 1 deeper, 0 same, -1 less.
    pub indent_status: i64,
    pub is_at_new_line: bool,
    pub can_use_block_collections: bool,
}

/// Reads any tag and anchor before a node's content, noting whether a line break followed them
/// and how the content is indented. `handles` maps `%TAG` handles to their prefixes.
pub(super) fn read_properties(
    cursor: &mut Cursor,
    handles: &HashMap<String, String>,
    request: &NodeRequest,
) -> ParseResult<PropertyScan> {
    let mut scan = PropertyScan {
        properties: Properties {
            tag: None,
            tag_position: cursor.position,
            anchor: None,
        },
        property_start: None,
        indent_status: 1,
        is_at_new_line: false,
        can_use_block_collections: request.context.is_block(),
    };
    if request.can_seek && cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
        mark_new_line(cursor, &mut scan, request);
    }
    if scan.indent_status != 1 {
        return Ok(scan);
    }
    // Keeps reading properties even after a line break changes the indentation, as js-yaml does.
    while read_next_property(cursor, handles, &mut scan)? {
        if cursor.skip_space_and_comments(ANY_INDENT)? > 0 {
            mark_new_line(cursor, &mut scan, request);
        } else {
            scan.can_use_block_collections = false;
        }
    }
    Ok(scan)
}

fn mark_new_line(cursor: &Cursor, scan: &mut PropertyScan, request: &NodeRequest) {
    scan.is_at_new_line = true;
    scan.can_use_block_collections = request.context.is_block();
    scan.indent_status = (cursor.line_indent - request.parent_indent).signum();
}

// Reads one property unless the cursor is not on one, or on one the node already has on a new line.
fn read_next_property(
    cursor: &mut Cursor,
    handles: &HashMap<String, String>,
    scan: &mut PropertyScan,
) -> ParseResult<bool> {
    if scan.is_at_new_line && is_repeated_property(cursor.peek(), &scan.properties) {
        return Ok(false);
    }
    let before = cursor.save();
    if !read_property(cursor, handles, &mut scan.properties)? {
        return Ok(false);
    }
    scan.property_start.get_or_insert(before);
    Ok(true)
}

fn is_repeated_property(ch: char, properties: &Properties) -> bool {
    (ch == '!' && properties.tag.is_some()) || (ch == '&' && properties.anchor.is_some())
}

fn read_property(
    cursor: &mut Cursor,
    handles: &HashMap<String, String>,
    properties: &mut Properties,
) -> ParseResult<bool> {
    let ch = cursor.peek();
    if ch == '!' {
        if properties.tag.is_some() {
            return Err(cursor.fail("duplication of a tag property"));
        }
        properties.tag_position = cursor.position;
        properties.tag = Some(read_tag(cursor, handles)?);
        return Ok(true);
    }
    if ch != '&' {
        return Ok(false);
    }
    if properties.anchor.is_some() {
        return Err(cursor.fail("duplication of an anchor property"));
    }
    properties.anchor = Some(read_node_name(cursor, NameKind::Anchor)?);
    Ok(true)
}

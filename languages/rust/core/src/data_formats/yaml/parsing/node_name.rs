use super::characters::{is_flow_indicator, is_white_space_or_line_break};
use super::cursor::{Cursor, END};
use super::ParseResult;

/// Which property a name belongs to, for the error when it is empty.
#[derive(Clone, Copy)]
pub(super) enum NameKind {
    Anchor,
    Alias,
}

/// Reads the name after an `&anchor` or `*alias` indicator, which the cursor is on.
pub(super) fn read_node_name(cursor: &mut Cursor, kind: NameKind) -> ParseResult<String> {
    let start = cursor.position + 1;
    let mut ch = cursor.advance();
    while ch != END && !is_white_space_or_line_break(ch) && !is_flow_indicator(ch) {
        ch = cursor.advance();
    }
    if cursor.position == start {
        let kind = match kind {
            NameKind::Anchor => "anchor",
            NameKind::Alias => "alias",
        };
        return Err(cursor.fail(&format!(
            "name of an {kind} node must contain at least one character"
        )));
    }
    Ok(cursor.text(start, cursor.position).iter().collect())
}

use super::item_writer::indentation;
use super::{INDENT, MAX_LINE_LENGTH};

/// `head statement` on one line when that is all there is and it fits; a block for more or longer.
pub fn block(head: &str, statements: &[String], depth: usize) -> Vec<String> {
    let indent = indentation(depth);
    if let [statement] = statements {
        let line = format!("{indent}{head} {statement}");
        if line.encode_utf16().count() <= MAX_LINE_LENGTH {
            return vec![line];
        }
    }
    let mut lines = vec![format!("{indent}{head} {{")];
    lines.extend(statements.iter().map(|s| format!("{indent}{INDENT}{s}")));
    lines.push(format!("{indent}}}"));
    lines
}

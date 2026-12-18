use super::characters::has_leading_space;
use super::folded_text::folded_text;
use super::scalar_layout::ScalarLayout;
use super::scalar_style::{content_indent, content_shift, fold_width, scalar_style, ScalarStyle};

const MAX_BYTE: u32 = 0xFF;

/// A string written as YAML, quoted or as a block when it has to be.
pub(super) fn scalar_text(layout: &ScalarLayout) -> String {
    let text = layout.text;
    let style = scalar_style(layout);
    match style {
        ScalarStyle::Plain => text.to_string(),
        ScalarStyle::SingleQuoted => format!("'{}'", text.replace('\'', "''")),
        ScalarStyle::DoubleQuoted => {
            format!("\"{}\"", text.chars().map(escaped).collect::<String>())
        }
        ScalarStyle::Literal | ScalarStyle::Folded => {
            let is_folded = style == ScalarStyle::Folded;
            let content = match fold_width(layout) {
                Some(width) if is_folded => folded_text(text, width),
                _ => text.to_string(),
            };
            let indicator = if is_folded { '>' } else { '|' };
            let body = indented_text(&content, content_shift(layout));
            format!(
                "{indicator}{}{}",
                block_header(layout),
                body.strip_suffix('\n').unwrap_or(&body)
            )
        }
    }
}

fn escaped(ch: char) -> String {
    if let Some(named) = named_escape(ch) {
        return named.to_string();
    }
    if !needs_escape(ch) {
        return ch.to_string();
    }
    let code = u32::from(ch);
    if code <= MAX_BYTE {
        format!("\\x{code:02X}")
    } else {
        format!("\\u{code:04X}")
    }
}

fn named_escape(ch: char) -> Option<&'static str> {
    Some(match ch {
        '\0' => "\\0",
        '\u{7}' => "\\a",
        '\u{8}' => "\\b",
        '\t' => "\\t",
        '\n' => "\\n",
        '\u{B}' => "\\v",
        '\u{C}' => "\\f",
        '\r' => "\\r",
        '\u{1B}' => "\\e",
        '"' => "\\\"",
        '\\' => "\\\\",
        '\u{85}' => "\\N",
        '\u{A0}' => "\\_",
        '\u{2028}' => "\\L",
        '\u{2029}' => "\\P",
        _ => return None,
    })
}

fn needs_escape(ch: char) -> bool {
    matches!(ch, '\u{0}'..='\u{1F}' | '\u{7F}'..='\u{A0}' | '\u{FEFF}' | '\u{FFFE}' | '\u{FFFF}')
}

// An indentation indicator when the text starts with spaces, then the chomping indicator.
fn block_header(layout: &ScalarLayout) -> String {
    let indent_indicator = if has_leading_space(layout.text) {
        content_indent(layout).to_string()
    } else {
        String::new()
    };
    format!("{indent_indicator}{}\n", chomping(layout.text))
}

fn chomping(text: &str) -> &'static str {
    if !text.ends_with('\n') {
        return "-";
    }
    if text == "\n" || text.ends_with("\n\n") {
        "+"
    } else {
        ""
    }
}

fn indented_text(text: &str, spaces: usize) -> String {
    let indent = " ".repeat(spaces);
    text.split_inclusive('\n')
        .map(|line| {
            if line == "\n" {
                line.to_string()
            } else {
                format!("{indent}{line}")
            }
        })
        .collect()
}

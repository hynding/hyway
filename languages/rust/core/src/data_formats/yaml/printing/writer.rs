//! Block-style YAML output in the layout of js-yaml's `dump`.

use std::cmp::Ordering;

use super::scalar_layout::ScalarLayout;
use super::scalar_style::scalar_style;
use super::scalar_text::scalar_text;
use super::yaml_number_text::yaml_number_text;
use crate::data_formats::json::JsonValue;
use crate::data_formats::yaml::YamlOptions;

const MAX_KEY_LENGTH: usize = 1024;
const MIN_COMPACT_INDENT: usize = 2;

/// Whether a collection may start on the line of its parent's `-` or `? key`.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Placement {
    Compact,
    OwnLine,
}

/// Where a collection's first entry goes.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Start {
    SameLine,
    NewLine,
}

/// Where a value is written: its nesting level, and whether a collection may share the line.
#[derive(Clone, Copy)]
struct Spot {
    level: usize,
    placement: Placement,
}

/// Where a collection's entries go: its nesting level, and whether the first shares the line.
#[derive(Clone, Copy)]
struct Body {
    level: usize,
    start: Start,
}

/// Writes one value as a YAML document.
pub(in crate::data_formats::yaml) struct Writer {
    options: YamlOptions,
    /// Whether the last scalar written keeps trailing line breaks that the next document must not absorb.
    is_open_ended: bool,
}

impl Writer {
    pub(in crate::data_formats::yaml) fn new(options: &YamlOptions) -> Self {
        Self {
            options: *options,
            is_open_ended: false,
        }
    }

    /// The YAML document for `value`, ending with a line break.
    pub(in crate::data_formats::yaml) fn write_document(mut self, value: &JsonValue) -> String {
        let root = Spot {
            level: 0,
            placement: Placement::Compact,
        };
        let text = format!("{}\n", self.write_value(value, root));
        if self.is_open_ended {
            format!("{text}...\n")
        } else {
            text
        }
    }

    fn write_value(&mut self, value: &JsonValue, spot: Spot) -> String {
        match value {
            JsonValue::Array(items) if items.is_empty() => self.write_empty("[]"),
            JsonValue::Object(entries) if entries.is_empty() => self.write_empty("{}"),
            JsonValue::Array(items) => {
                self.write_collection(spot, |writer, body| writer.write_sequence(items, body))
            }
            JsonValue::Object(entries) => {
                let entries = self.sorted_entries(entries);
                self.write_collection(spot, |writer, body| writer.write_mapping(&entries, body))
            }
            _ => self.write_scalar(value, spot.level),
        }
    }

    fn write_empty(&mut self, text: &str) -> String {
        self.is_open_ended = false;
        text.to_string()
    }

    fn write_collection(
        &mut self,
        spot: Spot,
        write_body: impl FnOnce(&mut Self, Body) -> String,
    ) -> String {
        let indent = self.options.indent;
        let level = spot.level;
        // With an indent of 1 a nested collection cannot share its parent's line.
        let can_share_line =
            spot.placement == Placement::Compact && !(indent < MIN_COMPACT_INDENT && level > 0);
        let start = if can_share_line {
            Start::SameLine
        } else {
            Start::NewLine
        };
        let body = write_body(self, Body { level, start });
        if start == Start::SameLine && level > 0 && indent > MIN_COMPACT_INDENT {
            return format!("{}{body}", " ".repeat(indent - MIN_COMPACT_INDENT));
        }
        body
    }

    fn sorted_entries<'a>(
        &self,
        entries: &'a [(String, JsonValue)],
    ) -> Vec<&'a (String, JsonValue)> {
        let mut sorted: Vec<_> = entries.iter().collect();
        if self.options.sort_keys {
            sorted.sort_by(|(left, _), (right, _)| compare_as_javascript(left, right));
        }
        sorted
    }

    // A collection that starts on the same line continues the line of its `-` or key.
    fn write_sequence(&mut self, items: &[JsonValue], body: Body) -> String {
        let mut result = String::new();
        let item_spot = Spot {
            level: body.level + 1,
            placement: Placement::Compact,
        };
        for item in items {
            let text = self.write_value(item, item_spot);
            if body.start == Start::NewLine || !result.is_empty() {
                result.push_str(&self.new_line(body.level));
            }
            result.push_str(if text.is_empty() || text.starts_with('\n') {
                "-"
            } else {
                "- "
            });
            result.push_str(&text);
        }
        result
    }

    fn write_mapping(&mut self, entries: &[&(String, JsonValue)], body: Body) -> String {
        let mut result = String::new();
        let level = body.level;
        for (key, value) in entries {
            if body.start == Start::NewLine || !result.is_empty() {
                result.push_str(&self.new_line(level));
            }
            let key_text = self.write_key(key, level + 1);
            let is_explicit = key.contains('\n') || is_too_long_for_key(&key_text);
            if is_explicit {
                result.push_str("? ");
                result.push_str(&key_text);
                result.push_str(&self.new_line(level));
            } else {
                result.push_str(&key_text);
            }
            let placement = if is_explicit {
                Placement::Compact
            } else {
                Placement::OwnLine
            };
            let value_spot = Spot {
                level: level + 1,
                placement,
            };
            let value_text = self.write_value(value, value_spot);
            result.push_str(if value_text.is_empty() || value_text.starts_with('\n') {
                ":"
            } else {
                ": "
            });
            result.push_str(&value_text);
        }
        result
    }

    fn write_key(&mut self, key: &str, level: usize) -> String {
        self.is_open_ended = false;
        scalar_text(&ScalarLayout {
            is_key: true,
            ..self.layout(key, level)
        })
    }

    fn write_scalar(&mut self, value: &JsonValue, level: usize) -> String {
        self.is_open_ended = false;
        match value {
            JsonValue::Null => "null".to_string(),
            JsonValue::Bool(flag) => flag.to_string(),
            JsonValue::Number(number) => yaml_number_text(*number),
            JsonValue::String(text) => {
                let layout = self.layout(text, level);
                self.is_open_ended =
                    scalar_style(&layout).is_block() && (text == "\n" || text.ends_with("\n\n"));
                scalar_text(&layout)
            }
            JsonValue::Array(_) | JsonValue::Object(_) => {
                unreachable!("collections are written by write_collection")
            }
        }
    }

    fn layout<'a>(&self, text: &'a str, level: usize) -> ScalarLayout<'a> {
        ScalarLayout {
            text,
            level,
            is_key: false,
            indent: self.options.indent,
            line_width: self.options.line_width,
        }
    }

    fn new_line(&self, level: usize) -> String {
        format!("\n{}", " ".repeat(self.options.indent * level))
    }
}

// JavaScript sorts strings by UTF-16 code units, which differs from Rust's order above U+FFFF.
fn compare_as_javascript(left: &str, right: &str) -> Ordering {
    left.encode_utf16().cmp(right.encode_utf16())
}

// Keys longer than 1024 characters must be written as explicit `? key` entries.
fn is_too_long_for_key(key_text: &str) -> bool {
    key_text.encode_utf16().count() > MAX_KEY_LENGTH && key_text.chars().count() > MAX_KEY_LENGTH
}

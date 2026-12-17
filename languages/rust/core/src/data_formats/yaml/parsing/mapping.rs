use super::cursor::Cursor;
use super::ParseResult;
use crate::data_formats::json::{number_text, JsonValue, ObjectEntries};

/// A key and value read from a mapping, with where the key starts for errors.
pub(super) struct MappingEntry {
    pub key: JsonValue,
    pub value: JsonValue,
    pub key_position: usize,
}

/// A mapping under construction; keys are strings, as in a JavaScript object.
#[derive(Default)]
pub(super) struct Mapping {
    entries: ObjectEntries,
}

impl Mapping {
    /// Adds the entry. Scalar keys become strings the way JavaScript converts them (`1` to "1",
    /// `null` to "null"); collection keys and repeated keys fail at the key's position.
    pub(super) fn insert(&mut self, entry: MappingEntry, cursor: &Cursor) -> ParseResult<()> {
        let key = match entry.key {
            JsonValue::Null => "null".to_string(),
            JsonValue::Bool(flag) => flag.to_string(),
            JsonValue::Number(number) => number_text(number),
            JsonValue::String(text) => text,
            JsonValue::Array(_) | JsonValue::Object(_) => {
                return Err(cursor.fail_at(
                    entry.key_position,
                    "object-based map does not support complex keys",
                ));
            }
        };
        if self.entries.contains(&key) {
            return Err(cursor.fail_at(entry.key_position, "duplicated mapping key"));
        }
        self.entries.insert(key, entry.value);
        Ok(())
    }

    pub(super) fn into_value(self) -> JsonValue {
        self.entries.into_value()
    }
}

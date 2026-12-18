use std::collections::{BTreeMap, HashMap};

use super::JsonValue;

/// Largest array index JavaScript sorts before other keys (2^32 - 2).
const MAX_ARRAY_INDEX: u64 = 4_294_967_294;

/// An object's entries under construction, in JavaScript's key order: integer-like keys first in
/// ascending order, then the rest as first inserted. Inserting is O(log n), so large objects
/// build in O(n log n).
#[derive(Default)]
pub(crate) struct ObjectEntries {
    indexed: BTreeMap<u64, (String, JsonValue)>,
    named: Vec<(String, JsonValue)>,
    named_positions: HashMap<String, usize>,
}

impl ObjectEntries {
    /// Whether `key` has been inserted.
    pub(crate) fn contains(&self, key: &str) -> bool {
        match array_index(key) {
            Some(index) => self.indexed.contains_key(&index),
            None => self.named_positions.contains_key(key),
        }
    }

    /// Adds `key: value` the way assigning to a JavaScript object does: an existing key keeps its
    /// place and takes the new value.
    pub(crate) fn insert(&mut self, key: String, value: JsonValue) {
        if let Some(index) = array_index(&key) {
            self.indexed.insert(index, (key, value));
            return;
        }
        if let Some(&position) = self.named_positions.get(&key) {
            self.named[position].1 = value;
            return;
        }
        self.named_positions.insert(key.clone(), self.named.len());
        self.named.push((key, value));
    }

    /// The finished object.
    pub(crate) fn into_value(self) -> JsonValue {
        JsonValue::Object(self.indexed.into_values().chain(self.named).collect())
    }
}

/// The integer a key spells when JavaScript treats it as an array index: "0", or digits
/// without a leading zero, up to 2^32 - 2.
fn array_index(key: &str) -> Option<u64> {
    let is_canonical = key == "0"
        || (!key.starts_with('0') && !key.is_empty() && key.bytes().all(|b| b.is_ascii_digit()));
    if !is_canonical {
        return None;
    }
    key.parse::<u64>()
        .ok()
        .filter(|index| *index <= MAX_ARRAY_INDEX)
}

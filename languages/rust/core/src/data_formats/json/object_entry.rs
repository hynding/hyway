use super::JsonValue;

/// Largest array index JavaScript sorts before other keys (2^32 - 2).
const MAX_ARRAY_INDEX: u64 = 4_294_967_294;

/// Adds `key` to an object's entries the way a JavaScript object does: an existing key keeps
/// its place and takes the new value, an integer-like key goes among the leading integer keys
/// in ascending order, and any other key goes last.
pub(crate) fn insert_object_entry(entries: &mut Vec<(String, JsonValue)>, key: String, value: JsonValue) {
    if let Some(entry) = entries.iter_mut().find(|(existing, _)| *existing == key) {
        entry.1 = value;
        return;
    }
    let Some(index) = array_index(&key) else {
        entries.push((key, value));
        return;
    };
    let position = entries
        .iter()
        .position(|(existing, _)| array_index(existing).is_none_or(|other| other > index))
        .unwrap_or(entries.len());
    entries.insert(position, (key, value));
}

/// The integer a key spells when JavaScript treats it as an array index: "0", or digits
/// without a leading zero, up to 2^32 - 2.
pub(crate) fn array_index(key: &str) -> Option<u64> {
    let is_canonical = key == "0" || (!key.starts_with('0') && !key.is_empty() && key.bytes().all(|b| b.is_ascii_digit()));
    if !is_canonical {
        return None;
    }
    key.parse::<u64>().ok().filter(|index| *index <= MAX_ARRAY_INDEX)
}

use std::collections::BTreeMap;

use crate::hyway::replaced_matches;

/// A text with the `values` in the blanks of their names (`{side}`); any other blank stays.
pub fn filled_blanks(text: &str, values: &BTreeMap<String, String>) -> String {
    replaced_matches(text, |_, rest| {
        let (name, _) = rest.strip_prefix('{')?.split_once('}')?;
        let value = values.get(name)?;
        Some((name.len() + "{}".len(), value.clone()))
    })
}

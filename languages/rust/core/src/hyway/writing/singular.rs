use super::items::Items;
use crate::hyway::type_names;

/// How plurals end, each with what the word ends in for one thing.
const ENDINGS: [(&str, &str); 3] = [("ies", "y"), ("es", ""), ("s", "")];

/// The type a plural (`list moves`, `counts`) stands for several of; `None` when there is none.
pub fn singular(items: &Items, plural: &str) -> Option<String> {
    ENDINGS.iter().find_map(|(ending, single)| {
        let name = format!("{}{single}", plural.strip_suffix(ending)?);
        let is_type = type_names::is_number(&name) || items.get(&name).is_some();
        is_type.then_some(name)
    })
}

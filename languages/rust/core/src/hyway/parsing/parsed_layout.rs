use std::collections::BTreeMap;

use crate::data_formats::json::JsonValue;
use crate::data_formats::yaml::{parsed_yaml, YamlError};

const TOPICS: &str = "topics";

/// By language: what it says of phrases, features or types.
type ByLanguage = BTreeMap<String, BTreeMap<String, String>>;

/// What a file's `## Layout` gives.
pub struct ParsedLayout {
    pub topics: Vec<String>,
    pub names: ByLanguage,
    pub features: ByLanguage,
    pub types: ByLanguage,
}

/// The entries of the map `value` is; none for anything else.
fn entries(value: &JsonValue) -> &[(String, JsonValue)] {
    match value {
        JsonValue::Object(entries) => entries,
        _ => &[],
    }
}

/// The entries of the map that `value` holds under `key`.
fn entries_under<'a>(value: &'a JsonValue, key: &str) -> &'a [(String, JsonValue)] {
    let found = entries(value).iter().find(|(name, _)| name == key);
    found.map_or(&[], |(_, held)| entries(held))
}

/// One key of each language's part of the layout: the names, the features or the types.
fn by_language(layout: &JsonValue, key: &str) -> ByLanguage {
    let languages = entries(layout).iter().filter(|(name, _)| name != TOPICS);
    languages
        .map(|(language, said)| {
            let spelled = entries_under(said, key).iter();
            let texts = spelled.filter_map(|(phrase, name)| match name {
                JsonValue::String(name) => Some((phrase.clone(), name.clone())),
                _ => None,
            });
            (language.clone(), texts.collect())
        })
        .collect()
}

/// Reads a layout block: `topics`, the game's topics in the order its files are written in (names
/// parted by commas), and by language `names`, the phrases it spells its own way, `features`, the
/// modules it builds only with a feature, and `types`, what it keeps the game's values of hyway's
/// own types in.
pub fn parsed_layout(text: &str) -> Result<ParsedLayout, YamlError> {
    let layout = parsed_yaml(text)?;
    let topics = entries(&layout)
        .iter()
        .find_map(|(key, value)| match value {
            JsonValue::String(topics) if key == TOPICS => Some(topics),
            _ => None,
        });
    let names = |topics: &String| {
        topics
            .split(',')
            .map(|t| t.trim_start().to_owned())
            .collect()
    };
    Ok(ParsedLayout {
        topics: topics.map_or_else(Vec::new, names),
        names: by_language(&layout, "names"),
        features: by_language(&layout, "features"),
        types: by_language(&layout, "types"),
    })
}

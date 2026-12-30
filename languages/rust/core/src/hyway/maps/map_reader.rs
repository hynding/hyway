use std::collections::BTreeMap;

use super::filled_template::placeholders;
use super::map_keys::{Section, NAMING, OPERATIONS, TYPES, VALUES};
use super::{HywayMap, Namer, Naming};
use crate::data_formats::json::JsonValue;
use crate::data_formats::yaml::parsed_yaml;
use crate::hyway::{HywayError, HywayLanguage};

const RESERVED: &str = "reserved";
const SECTIONS: [&str; 5] = [NAMING.0, TYPES.0, VALUES.0, OPERATIONS.0, RESERVED];

type Entries = Vec<(String, JsonValue)>;
type Texts = BTreeMap<String, String>;

/// Reads one map's sections, each refused by name when it is not what hyway reads.
struct MapReader {
    language: HywayLanguage,
    sections: Entries,
}

fn entries(value: JsonValue) -> Entries {
    match value {
        JsonValue::Object(entries) => entries,
        _ => Vec::new(),
    }
}

/// What `entries` say as text for each of `keys`, and the keys they say none for.
fn texts<'k>(entries: &Entries, keys: impl Iterator<Item = &'k str>) -> (Texts, Vec<&'k str>) {
    let mut texts = Texts::new();
    let mut missing = Vec::new();
    for key in keys {
        match entries.iter().find(|(name, _)| name == key) {
            Some((name, JsonValue::String(text))) => {
                texts.insert(name.clone(), text.clone());
            }
            _ => missing.push(key),
        }
    }
    (texts, missing)
}

impl MapReader {
    fn new(text: &str, language: HywayLanguage) -> Result<Self, HywayError> {
        let sections = entries(parsed_yaml(text)?);
        let reader = Self { language, sections };
        reader.refuse_unread(&reader.sections, ("", &SECTIONS))?;
        Ok(reader)
    }

    fn refusal(&self, problem: &str) -> HywayError {
        HywayError::new(format!("the {} map {problem}", self.language.name()))
    }

    fn entries(&self, section: &str) -> Entries {
        let found = self.sections.iter().find(|(name, _)| name == section);
        found.map_or_else(Vec::new, |(_, held)| entries(held.clone()))
    }

    /// Refuses a key among those `found` in a section that hyway does not read; the section of the
    /// sections themselves has no name.
    fn refuse_unread(
        &self,
        found: &Entries,
        (section, read): (&str, &[&str]),
    ) -> Result<(), HywayError> {
        let is_unread = |(key, _): &&(String, JsonValue)| !read.contains(&key.as_str());
        let Some((unread, _)) = found.iter().find(is_unread) else {
            return Ok(());
        };
        let place = if section.is_empty() { "" } else { ": " };
        Err(self.refusal(&format!(
            "says {section}{place}{unread}, which hyway does not read"
        )))
    }

    fn refuse_missing(&self, section: &str, missing: &[&str]) -> Result<(), HywayError> {
        if missing.is_empty() {
            return Ok(());
        }
        let keys = missing.join(", ");
        Err(self.refusal(&format!("does not say {section}: {keys}")))
    }

    /// What a map writes for a key puts every value the key names in its place, and no other.
    fn refuse_other_placeholders(&self, key: &str, template: &str) -> Result<(), HywayError> {
        let named = placeholders(key);
        let placed = placeholders(template);
        if let Some(missing) = named.iter().find(|name| !placed.contains(name)) {
            return Err(self.refusal(&format!("writes {key} without {{{missing}}}")));
        }
        if let Some(unknown) = placed.iter().find(|name| !named.contains(name)) {
            let problem = format!("writes {key} with an unknown {{{unknown}}}");
            return Err(self.refusal(&problem));
        }
        Ok(())
    }

    fn texts(&self, (section, keys): Section) -> Result<Texts, HywayError> {
        let entries = self.entries(section);
        self.refuse_unread(&entries, (section, keys))?;
        let (texts, missing) = texts(&entries, keys.iter().copied());
        self.refuse_missing(section, &missing)?;
        for key in keys {
            self.refuse_other_placeholders(key, &texts[*key])?;
        }
        Ok(texts)
    }

    fn reserved(&self) -> Result<Texts, HywayError> {
        let entries = self.entries(RESERVED);
        let (texts, missing) = texts(&entries, entries.iter().map(|(key, _)| key.as_str()));
        self.refuse_missing(RESERVED, &missing)?;
        Ok(texts)
    }

    fn naming(&self) -> Result<Naming, HywayError> {
        let rules = self.texts(NAMING)?;
        let namer = |kind: &str| {
            let rule = &rules[kind];
            Namer::from_rule(rule)
                .ok_or_else(|| self.refusal(&format!("cannot name a {kind} by {rule}")))
        };
        Ok(Naming {
            function: namer("function")?,
            predicate: namer("predicate")?,
            transition: namer("transition")?,
            creation: namer("creation")?,
            type_name: namer("type")?,
            constant: namer("constant")?,
        })
    }
}

/// The map that `text`, a language's `languages/hyway/maps/<language>.yaml`, holds. Fails when it
/// leaves out something hyway reads, says something hyway does not, or says it in a way hyway
/// cannot use, and when it is not YAML.
pub fn hyway_map(text: &str, language: HywayLanguage) -> Result<HywayMap, HywayError> {
    let reader = MapReader::new(text, language)?;
    Ok(HywayMap {
        naming: reader.naming()?,
        types: reader.texts(TYPES)?,
        values: reader.texts(VALUES)?,
        operations: reader.texts(OPERATIONS)?,
        reserved: reader.reserved()?,
    })
}

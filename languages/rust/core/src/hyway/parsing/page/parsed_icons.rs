use super::page_entries;
use crate::hyway::page::HywayArtworkIcon;
use crate::hyway::HywayError;

/// Reads an `## Icons` block: a line per colour with the icons asked for in it
/// (`white: restart, new level`).
pub fn parsed_icons(text: &str) -> Result<Vec<HywayArtworkIcon>, HywayError> {
    let lines: Vec<&str> = text.split('\n').collect();
    let entries = page_entries(&lines)?;
    let icons = entries.iter().flat_map(|entry| {
        entry.value.split(", ").map(|name| HywayArtworkIcon {
            name: name.to_owned(),
            colour: entry.key.to_owned(),
        })
    });
    Ok(icons.collect())
}

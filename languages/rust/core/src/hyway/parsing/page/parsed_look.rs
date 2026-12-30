use super::{page_entries, page_refusal, PageEntry};
use crate::hyway::page::{HywayLook, HywayLookColour, HywayLookPart};
use crate::hyway::HywayError;

const COLOURS: &str = "colours";
const LAYOUT: &str = "layout";

fn part(entry: &PageEntry) -> Result<HywayLookPart, HywayError> {
    let PageEntry { key, value, .. } = entry;
    if value.is_empty() {
        return Err(page_refusal(&format!("{key}:")));
    }
    let (name, state) = key.split_once(" when ").unwrap_or((key, ""));
    Ok(HywayLookPart {
        name: name.to_owned(),
        state: state.to_owned(),
        says: value.split(", ").map(ToOwned::to_owned).collect(),
    })
}

fn colours(entry: &PageEntry) -> Result<Vec<HywayLookColour>, HywayError> {
    if !entry.value.is_empty() {
        return Err(page_refusal(&format!("{COLOURS}: {}", entry.value)));
    }
    let named = page_entries(&entry.inner)?.into_iter();
    let named = named.map(|PageEntry { key, value, .. }| HywayLookColour {
        name: key.to_owned(),
        value: value.to_owned(),
    });
    Ok(named.collect())
}

/// Reads a `## Look` block: the names under `colours`, the `layout`, and a line per part of the page
/// (`header: on bar, 8 round at the top`), whose name may end in a state (`buttons when hovered`).
/// Refuses a line that says nothing.
pub fn parsed_look(text: &str) -> Result<HywayLook, HywayError> {
    let lines: Vec<&str> = text.split('\n').collect();
    let mut look = HywayLook::default();
    for entry in &page_entries(&lines)? {
        match entry.key {
            COLOURS => look.colours = colours(entry)?,
            LAYOUT => entry.value.clone_into(&mut look.layout),
            _ => look.parts.push(part(entry)?),
        }
    }
    Ok(look)
}

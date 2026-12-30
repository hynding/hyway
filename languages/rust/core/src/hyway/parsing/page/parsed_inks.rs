use super::page_entries;
use crate::hyway::HywayError;

/// Reads an `## Inks` block: a line per ink with its name and what it stands for
/// (`limb: lined #264653, 7 thick`).
pub fn parsed_inks(text: &str) -> Result<Vec<(String, String)>, HywayError> {
    let lines: Vec<&str> = text.split('\n').collect();
    let entries = page_entries(&lines)?.into_iter();
    let inks = entries.map(|entry| (entry.key.to_owned(), entry.value.to_owned()));
    Ok(inks.collect())
}

use super::{page_entries, page_refusal, PageEntry};
use crate::hyway::page::{HywayPageRange, HywayPageSetting};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::{parsed_expression, text_parts};
use crate::hyway::HywayError;
use Part::{Is, Longest, LongestWithout, Shortest};

/// Whether `text` is a phrase an option may have.
fn is_option(text: &str) -> bool {
    let is_word = |c: char| c.is_ascii_lowercase() || c.is_ascii_digit() || c == ' ';
    text.starts_with(|c: char| c.is_ascii_lowercase()) && text.chars().all(is_word)
}

/// An option, with the numbers it goes from and to when the `text` says them.
fn ranged(text: &str) -> (&str, Option<HywayPageRange>) {
    let pattern = [Shortest, Is(", from "), Shortest, Is(" to "), Longest];
    match captures(&pattern, text) {
        Some([option, from, to]) => {
            let (from, to) = (parsed_expression(from), parsed_expression(to));
            (option, Some(HywayPageRange { from, to }))
        }
        None => (text, None),
    }
}

fn setting(entry: &PageEntry, group: &str) -> Result<HywayPageSetting, HywayError> {
    let shown = captures(&[Longest, Is(", shown when "), Longest], entry.value);
    let always = shown.map_or(entry.value, |[always, _]| always);
    let without = captures(&[Longest, Is(", or No "), LongestWithout(",")], always);
    let (option, range) = ranged(without.map_or(always, |[numbered, _]| numbered));
    if !is_option(option) {
        return Err(page_refusal(&format!("{}: {}", entry.key, entry.value)));
    }
    Ok(HywayPageSetting {
        group: group.to_owned(),
        label: text_parts(entry.key),
        option: option.to_owned(),
        range,
        without: without.map_or_else(String::new, |[_, thing]| format!("No {thing}")),
        shown: shown.map(|[_, condition]| parsed_expression(condition)),
    })
}

/// Reads the lines under a page's `settings`: `Label: <option>`, which may go on with `, from
/// <number> to <number>`, `, or No <thing>` and `, shown when <condition>`, or `Heading:` with such
/// lines indented under it. Refuses a line that is neither.
pub fn parsed_settings(lines: &[&str]) -> Result<Vec<HywayPageSetting>, HywayError> {
    let mut settings = Vec::new();
    for entry in page_entries(lines)? {
        if entry.value.is_empty() {
            for inner in page_entries(&entry.inner)? {
                settings.push(setting(&inner, entry.key)?);
            }
        } else {
            settings.push(setting(&entry, "")?);
        }
    }
    Ok(settings)
}

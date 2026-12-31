use super::{
    guarded_text, page_entries, page_refusal, parsed_action, parsed_guide, parsed_overlay,
    parsed_page_button, parsed_page_clock, parsed_settings, PageEntry,
};
use crate::hyway::page::{
    HywayPage, HywayPageAction, HywayPageButton, HywayPageKey, HywayPageMoving, HywayPageValue,
};
use crate::hyway::parsing::{parsed_expression, text_parts};
use crate::hyway::{HywayError, HywayExpression, HywayGuard};

const KEYS: [&str; 17] = [
    "title", "shows", "message", "buttons", "controls", "settings", "address", "keys", "ticks",
    "steps", "moving", "margin", "leaving", "pointing", "help", "overlay", "guide",
];
/// The keys that may say when what is under them holds: `overlay unless <condition>:`.
const GUARDED_KEYS: [&str; 2] = ["overlay", "guide"];

/// An entry of a page, and when it holds.
#[derive(Clone, Default)]
struct GuardedEntry<'t> {
    entry: PageEntry<'t>,
    guard: Option<HywayGuard>,
}

/// The entries of a page block.
struct PageBlock<'t> {
    entries: Vec<GuardedEntry<'t>>,
}

/// An entry with its key parted from what it says about when it holds.
fn guarded_entry(entry: PageEntry) -> Result<GuardedEntry, HywayError> {
    let (key, guard) = guarded_text(entry.key);
    let known: &[&str] = if guard.is_none() {
        &KEYS
    } else {
        &GUARDED_KEYS
    };
    if !known.contains(&key) {
        return Err(page_refusal(&format!("{}:", entry.key)));
    }
    let entry = PageEntry { key, ..entry };
    Ok(GuardedEntry { entry, guard })
}

impl<'t> PageBlock<'t> {
    /// What stands under `key`: an empty entry when the page does not have it.
    fn said(&self, key: &str) -> GuardedEntry<'t> {
        let found = self.entries.iter().find(|said| said.entry.key == key);
        found.cloned().unwrap_or_default()
    }

    /// What stands after `key` on its line, "" for nothing.
    fn value(&self, key: &str) -> &'t str {
        self.said(key).entry.value
    }

    fn inner(&self, key: &str) -> Result<Vec<PageEntry<'t>>, HywayError> {
        page_entries(&self.said(key).entry.inner)
    }

    fn buttons(&self, key: &str) -> Result<Vec<HywayPageButton>, HywayError> {
        let entries = self.inner(key)?;
        let buttons = entries
            .iter()
            .map(|entry| parsed_page_button(entry.key, entry.value));
        Ok(buttons.collect())
    }
}

/// A value the page shows: a text where it has braces in it, and an expression otherwise.
fn shown(text: &str) -> HywayExpression {
    if text.contains('{') {
        HywayExpression::Text(text_parts(text))
    } else {
        parsed_expression(text)
    }
}

/// The transition of the page that takes in each event once it has played out, "" for none.
fn step(text: &str) -> Result<String, HywayError> {
    let phrase = text.strip_suffix(" each event").unwrap_or_default();
    if phrase.is_empty() && !text.is_empty() {
        return Err(page_refusal(&format!("steps: {text}")));
    }
    Ok(phrase.to_owned())
}

/// What is done and the trailing `when` or `unless` it is done under.
fn guarded_action(text: &str) -> HywayPageAction {
    let (said, guard) = guarded_text(text);
    HywayPageAction {
        action: parsed_action(said),
        guard,
    }
}

/// Reads `<number> ms` or `<number> ms a cell`, either with a trailing `when`.
fn moving(text: &str) -> Option<HywayPageMoving> {
    let (ms, rest) = text.split_once(" ms")?;
    let per_cell = rest.strip_prefix(" a cell");
    let rest = per_cell.unwrap_or(rest);
    let condition = rest.strip_prefix(" when ").filter(|said| !said.is_empty());
    let is_number = !ms.is_empty() && ms.chars().all(|c| c.is_ascii_digit());
    (is_number && (rest.is_empty() || condition.is_some())).then(|| HywayPageMoving {
        ms: ms.to_owned(),
        is_per_cell: per_cell.is_some(),
        condition: condition.map(parsed_expression),
    })
}

fn page_moving(text: &str) -> Result<Option<HywayPageMoving>, HywayError> {
    if text.is_empty() {
        return Ok(None);
    }
    let refusal = || page_refusal(&format!("moving: {text}"));
    moving(text).ok_or_else(refusal).map(Some)
}

/// What `read` makes of `text`; nothing of an empty one.
fn read_when_said<Said>(text: &str, read: fn(&str) -> Said) -> Option<Said> {
    (!text.is_empty()).then(|| read(text))
}

/// Reads a page block: its `title`, what it `shows` (`Label: value`), its `message`, a value too,
/// its `buttons`, `controls` and `keys` (`name: what it does`, a key's with a trailing `when` or
/// `unless`), its `settings`, the options its `address` may set, what it `ticks`, what its `steps`
/// do (`<transition> each event`), `moving` (`<number> ms`, or `<number> ms a cell`, with a
/// trailing `when`), the cells its `margin` is wide, what `leaving` it and `pointing` at its board
/// do (each with a trailing `when` or `unless`), a line of `help` and two tables, its `overlay` and its `guide`, whose keys
/// may end in a `when` or an `unless`. Refuses a line that is none of these.
pub fn parsed_page(text: &str) -> Result<HywayPage, HywayError> {
    let lines: Vec<&str> = text.split('\n').collect();
    let entries = page_entries(&lines)?.into_iter().map(guarded_entry);
    let page = PageBlock {
        entries: entries.collect::<Result<_, _>>()?,
    };
    let (overlay, guide) = (page.said("overlay"), page.said("guide"));
    let shows = page
        .inner("shows")?
        .into_iter()
        .map(|entry| HywayPageValue {
            label: entry.key.to_owned(),
            source: shown(entry.value),
        });
    let keys = page.inner("keys")?.into_iter().map(|entry| HywayPageKey {
        name: entry.key.to_owned(),
        does: guarded_action(entry.value),
    });
    let address = page.value("address").split(", ");
    Ok(HywayPage {
        title: page.value("title").to_owned(),
        shows: shows.collect(),
        message: read_when_said(page.value("message"), shown),
        buttons: page.buttons("buttons")?,
        controls: page.buttons("controls")?,
        settings: parsed_settings(&page.said("settings").entry.inner)?,
        address: address
            .filter(|option| !option.is_empty())
            .map(ToOwned::to_owned)
            .collect(),
        keys: keys.collect(),
        clock: parsed_page_clock(page.value("ticks"))?,
        step: step(page.value("steps"))?,
        margin: page.value("margin").to_owned(),
        leaving: read_when_said(page.value("leaving"), guarded_action),
        pointing: read_when_said(page.value("pointing"), guarded_action),
        moving: page_moving(page.value("moving"))?,
        help: page.value("help").to_owned(),
        overlay: parsed_overlay(&overlay.entry.inner, overlay.guard)?,
        guide: parsed_guide(&guide.entry.inner, guide.guard)?,
    })
}

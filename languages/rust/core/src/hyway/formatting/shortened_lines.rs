use std::collections::BTreeSet;

use super::{introduced_words, Vocabulary};
use crate::hyway::named_words::is_word;
use crate::hyway::parsing::word_start;
use crate::hyway::replaced_matches;

/// The start of a run of numbers, `up to`, is what `up` before a `to` would be read as.
const RUN_START: &str = "up";
const GUARDS: [&str; 2] = [" when ", " unless "];
/// What comes before a message or a pattern at a line's end: the words in its quotes are its own.
const TEXT_WORDS: [&str; 2] = ["with ", "written "];
const REFUSAL: &str = "refuse with \"";

/// Whether the text is a phrase: lowercase words and numbers, starting with a letter.
fn is_phrase(text: &str) -> bool {
    let is_part = |c: char| c.is_ascii_lowercase() || c.is_ascii_digit() || c == ' ';
    text.starts_with(|c: char| c.is_ascii_lowercase()) && text.chars().all(is_part)
}

/// The list and the guard, or "", that what follows the last `from` of a `take` gives.
fn list_and_guard(rest: &str) -> Option<(&str, &str)> {
    let guards = GUARDS.iter().filter_map(|word| {
        let start = rest.find(word)?;
        (start + word.len() < rest.len()).then_some(start)
    });
    let (list, guard) = rest.split_at(guards.min().unwrap_or(rest.len()));
    is_phrase(list).then_some((list, guard))
}

/// A line with `remove` for a `take` from one of `lists`, whose items it loses.
fn with_remove(line: &str, lists: &[&str]) -> Option<String> {
    let said = line.trim_start();
    let said = said.strip_prefix("Then ").unwrap_or(said);
    let start = &line[..line.len() - said.len()];
    let taken = said.strip_prefix("take ")?;
    let mut places = taken.rmatch_indices(" from ");
    let (item, (list, guard)) = places.find_map(|(place, from)| {
        let found = list_and_guard(&taken[place + from.len()..])?;
        (place > 0).then_some((&taken[..place], found))
    })?;
    let is_list = lists.contains(&list);
    is_list.then(|| format!("{start}remove {item} from {list}{guard}"))
}

/// Whether the line holds a message or a pattern.
fn has_text(line: &str) -> bool {
    let quoted = line
        .strip_suffix('"')
        .and_then(|rest| rest.rsplit_once('"'));
    let is_after_word = quoted.is_some_and(|(before, _)| {
        let mut starts = TEXT_WORDS
            .iter()
            .filter_map(|word| before.strip_suffix(word));
        starts.any(|start| !start.ends_with(is_word))
    });
    is_after_word || word_start(line, REFUSAL).is_some()
}

/// A line with `words` out of their quotes.
fn with_bare_words(line: &str, words: &BTreeSet<&str>) -> String {
    if has_text(line) {
        return line.to_owned();
    }
    replaced_matches(line, |_, rest| {
        let (word, after) = rest.strip_prefix('"')?.split_once('"')?;
        if !is_phrase(word) {
            return None;
        }
        let after = after.strip_prefix(" to");
        let is_run = word == RUN_START && after.is_some_and(|after| !after.starts_with(is_word));
        let length = word.len() + "\"\"".len();
        let is_bare = words.contains(word) && !is_run;
        Some((
            length,
            if is_bare { word } else { &rest[..length] }.to_owned(),
        ))
    })
}

/// Lines of one item's logic, or of the steps, with a choice word out of its quotes where no name is
/// the same and nothing in the game is a text, and `remove` for a `take` from a list.
pub fn shortened_lines(lines: &[&str], vocabulary: &Vocabulary) -> Vec<String> {
    let introduced = introduced_words(lines);
    let is_introduced = |word: &str| introduced.contains(word);
    let lists = vocabulary.lists.iter().map(String::as_str);
    let lists: Vec<&str> = lists.filter(|list| !is_introduced(list)).collect();
    let words = vocabulary.words.iter().map(String::as_str);
    let words = words.filter(|word| {
        let taken = [&vocabulary.names, &vocabulary.options];
        !vocabulary.has_texts
            && !taken.iter().any(|taken| taken.contains(*word))
            && !is_introduced(word)
    });
    let words = words.collect();
    let shorten = |line: &&str| {
        let removed = with_remove(line, &lists);
        with_bare_words(removed.as_deref().unwrap_or(line), &words)
    };
    lines.iter().map(shorten).collect()
}

use std::cmp::Reverse;

use super::quoted_parts::TextStretch;
use super::{introduced_words, quoted_parts, Vocabulary};
use crate::hyway::named_words::is_word;
use crate::hyway::parsing::parsed_logic;
use crate::hyway::replaced_matches;

const OPTIONS: &str = "options";
const OF_OPTIONS: &str = " of options";

/// The options that nothing else the lines can see has a name or a field for.
fn bare_options<'v>(lines: &[&str], vocabulary: &'v Vocabulary) -> Vec<&'v str> {
    let introduced = introduced_words(lines);
    // The options an item is handed need not be those of the state, which a bare name reads.
    if introduced.contains(OPTIONS) {
        return Vec::new();
    }
    let inputs = parsed_logic(lines).inputs;
    let inputs = inputs.iter().map(|input| &input.type_name);
    let seen = vocabulary.state_types.iter().chain(inputs);
    let seen = seen.filter(|type_name| *type_name != OPTIONS);
    let seen: Vec<_> = seen
        .filter_map(|type_name| vocabulary.fields.get(type_name))
        .collect();
    let options = vocabulary.options.iter();
    let bare = options.filter(|option| {
        let taken = [&vocabulary.names, &vocabulary.words];
        !taken.iter().any(|taken| taken.contains(*option))
            && !introduced.contains(option.as_str())
            && !seen.iter().any(|fields| fields.contains(*option))
    });
    bare.map(String::as_str).collect()
}

/// The options of a game, and those of them that a bare name may stand for.
struct Shortening<'v> {
    /// One option may end with the name of another: the longest is the one that is meant.
    longest_first: Vec<&'v str>,
    bare: Vec<&'v str>,
}

impl Shortening<'_> {
    fn shortened(&self, text: &str) -> String {
        replaced_matches(text, |before, rest| {
            if before.ends_with(is_word) {
                return None;
            }
            let mut options = self.longest_first.iter();
            let option = options.find(|option| {
                let after = rest.strip_prefix(**option);
                let after = after.and_then(|after| after.strip_prefix(OF_OPTIONS));
                after.is_some_and(|after| !after.starts_with(is_word))
            })?;
            let length = option.len() + OF_OPTIONS.len();
            let is_bare = self.bare.contains(option);
            let written = if is_bare { option } else { &rest[..length] };
            Some((length, written.to_owned()))
        })
    }

    /// A text with what its braces hold shortened, and its own words kept.
    fn shortened_text(&self, text: &str) -> String {
        replaced_matches(text, |_, rest| {
            let length = rest.starts_with('{').then(|| rest.find('}'))?? + 1;
            Some((length, self.shortened(&rest[..length])))
        })
    }
}

/// Lines of one item's logic with `width` for `width of options`, where nothing else has that name or
/// that field and the options are not an input. The words of a text are kept, but for what its braces
/// hold.
pub fn bare_option_lines(lines: Vec<String>, vocabulary: &Vocabulary) -> Vec<String> {
    let read: Vec<&str> = lines.iter().map(String::as_str).collect();
    let bare = bare_options(&read, vocabulary);
    if bare.is_empty() {
        return lines;
    }
    let mut longest_first: Vec<&str> = vocabulary.options.iter().map(String::as_str).collect();
    longest_first.sort_by_key(|option| Reverse(option.len()));
    let shortening = Shortening {
        longest_first,
        bare,
    };
    let shorten = |line: &&str| {
        let parts = quoted_parts(line).into_iter();
        let parts = parts.map(|part| match part {
            TextStretch::Quoted(text) => shortening.shortened_text(text),
            TextStretch::Plain(text) => shortening.shortened(text),
        });
        parts.collect()
    };
    read.iter().map(shorten).collect()
}

use std::collections::BTreeSet;

const MARK: char = '_';

/// The names some lines introduce (`_place_`), of whatever kind: what they mean is not looked into.
pub fn introduced_words<'t>(lines: &[&'t str]) -> BTreeSet<&'t str> {
    let mut words = BTreeSet::new();
    for line in lines {
        let mut rest = *line;
        while let Some((_, after)) = rest.split_once(MARK) {
            rest = after;
            if let Some((word, next)) = after.split_once(MARK).filter(|(word, _)| !word.is_empty())
            {
                words.insert(word);
                rest = next;
            }
        }
    }
    words
}

use std::collections::BTreeMap;

use super::{filled_blanks, PictureLine};
use crate::hyway::writing::{refusal, Written};

type Blanks = BTreeMap<String, String>;

const SEPARATOR: &str = ", ";

fn indent(line: &str) -> usize {
    line.len() - line.trim_start().len()
}

/// The names and the list of `each _x_, _y_ in 150 180, 190 230`: the lines under it once for each,
/// with its values.
fn each(text: &str) -> Option<(&str, &str)> {
    let (names, list) = text.strip_prefix("each ")?.split_once(" in ")?;
    let is_marked = |name: &str| {
        let bare = name
            .strip_prefix('_')
            .and_then(|rest| rest.strip_suffix('_'));
        bare.is_some_and(|bare| !bare.is_empty() && !bare.contains('_'))
    };
    let is_each = names.split(SEPARATOR).all(is_marked) && !list.is_empty();
    is_each.then_some((names, list))
}

/// The values each time round gives the names.
fn rounds(names: &str, list: &str) -> Written<Vec<Blanks>> {
    let phrases: Vec<&str> = names.split(SEPARATOR).collect();
    let rounds = list.split(SEPARATOR).map(|round| {
        let values: Vec<&str> = round.split(' ').collect();
        if values.len() != phrases.len() {
            return Err(refusal(format!(
                "hyway cannot give \"{round}\" to \"{names}\" in a picture"
            )));
        }
        let pairs = phrases.iter().zip(values);
        let blanks =
            pairs.map(|(name, value)| (name.trim_matches('_').to_owned(), value.to_owned()));
        Ok(blanks.collect())
    });
    rounds.collect()
}

/// The lines that draw a picture as a tree, by their indent, with `values` in their blanks and the
/// lines under an `each` written once for each of its values. Fails for an `each` that gives a name
/// no value.
pub fn picture_lines(lines: &[&str], values: &Blanks) -> Written<Vec<PictureLine>> {
    let mut read = Vec::new();
    let mut left = lines;
    while let Some((first, others)) = left.split_first() {
        let is_out = |line: &&str| indent(line) <= indent(first);
        let end = others.iter().position(is_out).unwrap_or(others.len());
        let (inner, rest) = others.split_at(end);
        let text = filled_blanks(first.trim(), values);
        if let Some((names, list)) = each(&text) {
            for round in rounds(names, list)? {
                let mut given = values.clone();
                given.extend(round);
                read.extend(picture_lines(inner, &given)?);
            }
        } else {
            let inner = picture_lines(inner, values)?;
            read.push(PictureLine { text, inner });
        }
        left = rest;
    }
    Ok(read)
}

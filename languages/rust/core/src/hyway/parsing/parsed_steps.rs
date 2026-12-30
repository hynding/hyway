use super::captures::{captures, Part};
use super::inner_lines::{depth, inner_lines};
use super::{parsed_expression, parsed_sentence};
use crate::hyway::{HywaySentenceKind, HywayStep, HywayStepLine, HywayStepLineKind};
use Part::{Is, Longest, LongestWithout, OneOf, Shortest};

type Kind = HywayStepLineKind;

const NAME: Part = LongestWithout("_");
/// The forms a line may take: the first that reads a line is its reading.
const FORMS: [fn(&str) -> Option<Kind>; 5] = [refused, expected, tabled, set_up, sentence];

/// Reads an `each` with the lines under it. It has no `as`: one that has is a value.
fn each(text: &str, inner: &[&str]) -> Option<Kind> {
    let [name, list] = captures(&[Is("each _"), NAME, Is("_ in "), Longest], text)?;
    Some(Kind::Each {
        name: name.to_owned(),
        list: parsed_expression(list),
        lines: step_lines(inner),
    })
}

fn refused(text: &str) -> Option<Kind> {
    let pattern = [Is("expect "), Longest, Is(" refuses with "), Longest];
    let [creation, message] = captures(&pattern, text)?;
    let sentence = parsed_sentence(&format!("do {creation}"));
    matches!(sentence.kind, HywaySentenceKind::Do { .. }).then(|| Kind::Refused {
        sentence,
        message: message.to_owned(),
    })
}

fn expected(text: &str) -> Option<Kind> {
    let [said] = captures(&[Is("expect "), Longest], text)?;
    if let Some([name]) = captures(&[Longest, Is(" is not nothing")], said) {
        return Some(Kind::Present(name.to_owned()));
    }
    let negated = captures(&[Is("not "), Longest], said);
    Some(Kind::Expect {
        is_negated: negated.is_some(),
        condition: parsed_expression(negated.map_or(said, |[condition]| condition)),
    })
}

/// Reads the lines that end in `from the table`.
fn tabled(text: &str) -> Option<Kind> {
    let from_table = Is(" from the table");
    if let Some([phrase]) = captures(&[Is("fill "), Longest, from_table], text) {
        return Some(Kind::Fill(phrase.to_owned()));
    }
    let pattern = [Is("where _"), NAME, Is("_ is "), Longest, from_table];
    let [name, type_name] = captures(&pattern, text)?;
    Some(Kind::Table {
        name: name.to_owned(),
        type_name: type_name.replace('*', ""),
    })
}

/// Reads the type of a step's own input, with how the scenario writes it where it follows a
/// pattern, and `native`.
fn set_up(text: &str) -> Option<Kind> {
    if text == "native" {
        return Some(Kind::Native);
    }
    let [start, is] = [Is("where _"), Is("_ is ")];
    let written = [
        start,
        NAME,
        is,
        Shortest,
        Is(" written \""),
        Longest,
        Is("\""),
    ];
    let plain = [start, NAME, is, Longest];
    let [name, type_name, pattern] = captures(&written, text)
        .or_else(|| captures(&plain, text).map(|[name, type_name]| [name, type_name, ""]))?;
    Some(Kind::Written {
        name: name.to_owned(),
        type_name: type_name.replace('*', ""),
        pattern: pattern.to_owned(),
    })
}

fn sentence(text: &str) -> Option<Kind> {
    let sentence = parsed_sentence(text);
    (sentence.kind != HywaySentenceKind::Unknown).then_some(Kind::Sentence(sentence))
}

/// The lines of the least depth, each with the deeper lines beneath it.
fn step_lines(lines: &[&str]) -> Vec<HywayStepLine> {
    let outer_depth = lines.iter().map(|line| depth(line)).min().unwrap_or(0);
    let is_outer = |(_, line): &(usize, &&str)| depth(line) == outer_depth;
    lines
        .iter()
        .enumerate()
        .filter(is_outer)
        .map(|(index, line)| {
            let text = line.trim();
            let inner = inner_lines(&lines[index + 1..], outer_depth);
            HywayStepLine {
                text: text.to_owned(),
                kind: each(text, inner)
                    .or_else(|| FORMS.iter().find_map(|form| form(text)))
                    .unwrap_or(Kind::Unknown),
            }
        })
        .collect()
}

/// Reads a block of steps: each Gherkin line that is not indented starts a step, and the lines
/// indented beneath it say what it means. A line that is neither is left out.
pub fn parsed_steps(text: &str) -> Vec<HywayStep> {
    let lines: Vec<&str> = text.split('\n').collect();
    let words = OneOf(&["Given", "When", "Then"]);
    lines
        .iter()
        .enumerate()
        .filter_map(|(index, line)| {
            let [word, sentence] = captures(&[words, Is(" "), Longest], line)?;
            Some(HywayStep {
                word: word.to_owned(),
                sentence: sentence.to_owned(),
                lines: step_lines(inner_lines(&lines[index + 1..], 0)),
            })
        })
        .collect()
}

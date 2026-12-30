use super::captures::{captures, Part};
use super::inner_lines::{depth, inner_lines};
use super::{parsed_expression, parsed_sentence, ruled_sentences};
use crate::hyway::{HywayBranch, HywaySentence, HywaySentenceKind};
use Part::{Is, Longest, LongestWithout, OneOf};

type Kind = HywaySentenceKind;

const FIRST_BRANCH: &str = "when";
const LAST_BRANCH: &str = "otherwise";

/// Reads a block whose head is `each _name_ in list`; `None` for any other.
fn each_block(text: &str, inner: &[&str]) -> Option<Kind> {
    let pattern = [Is("each _"), LongestWithout("_"), Is("_ in "), Longest];
    let [name, list] = captures(&pattern, text)?;
    Some(Kind::Each {
        name: name.to_owned(),
        list: parsed_expression(list),
        sentences: parsed_sentences(inner),
    })
}

/// Reads a block's branch, whose head is `when c`, `otherwise when c` or `otherwise`; `None` when
/// `text` is no head.
fn branch(text: &str, inner: &[&str]) -> Option<HywayBranch> {
    let heads = OneOf(&["when ", "otherwise when ", "otherwise "]);
    let conditioned = captures(&[heads, Longest], text);
    if conditioned.is_none() && ![FIRST_BRANCH, LAST_BRANCH].contains(&text) {
        return None;
    }
    Some(HywayBranch {
        condition: conditioned.map(|[_, condition]| parsed_expression(condition)),
        sentences: parsed_sentences(inner),
    })
}

fn block(text: &str, kind: Kind) -> HywaySentence {
    HywaySentence {
        text: text.to_owned(),
        guard: None,
        kind,
    }
}

/// Adds the block whose head is `text` to `sentences`: a branch of the `when` it continues, or a
/// block of its own. Says whether it is one.
fn is_block_added(sentences: &mut Vec<HywaySentence>, text: &str, inner: &[&str]) -> bool {
    if inner.is_empty() {
        return false;
    }
    if let Some(each) = each_block(text, inner) {
        sentences.push(block(text, each));
        return true;
    }
    let Some(branch) = branch(text, inner) else {
        return false;
    };
    let latest = sentences.last_mut().map(|sentence| &mut sentence.kind);
    match latest {
        Some(Kind::When(branches)) if !text.starts_with(FIRST_BRANCH) => branches.push(branch),
        _ => sentences.push(block(text, Kind::When(vec![branch]))),
    }
    true
}

/// Reads sentences that share one depth; the deeper lines under a block's head are its own, and
/// those under any other sentence are the rules its call is handed.
pub fn parsed_sentences(lines: &[&str]) -> Vec<HywaySentence> {
    let mut sentences = Vec::new();
    let outer_depth = lines.first().map_or(0, |line| depth(line));
    let mut rest = lines;
    while let Some((line, after)) = rest.split_first() {
        let text = line.trim();
        let inner = inner_lines(after, outer_depth);
        if !is_block_added(&mut sentences, text, inner) {
            sentences.extend(ruled_sentences(parsed_sentence(text), inner));
        }
        rest = &after[inner.len()..];
    }
    sentences
}

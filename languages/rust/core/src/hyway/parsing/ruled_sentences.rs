use super::{is_drawing_ending_read, parsed_rule};
use crate::hyway::{HywayCall, HywayExpression, HywaySentence, HywaySentenceKind};

fn unknown(line: &str) -> HywaySentence {
    HywaySentence {
        text: line.trim().to_owned(),
        guard: None,
        kind: HywaySentenceKind::Unknown,
    }
}

/// The call a sentence's value is, when it is one.
fn call_mut(sentence: &mut HywaySentence) -> Option<&mut HywayCall> {
    match &mut sentence.kind {
        HywaySentenceKind::Let { value, .. }
        | HywaySentenceKind::Give(value)
        | HywaySentenceKind::Set { value, .. } => match value {
            HywayExpression::Call(call) => Some(call),
            _ => None,
        },
        _ => None,
    }
}

/// A sentence with the lines under it: the rules its call is handed, or the endings of a `draw`. A
/// line that is neither, or that stands under a sentence whose value is no call, comes before it as
/// an `Unknown` sentence, so that writing fails with that line and not with the rule the call
/// lacks.
pub fn ruled_sentences(mut sentence: HywaySentence, lines: &[&str]) -> Vec<HywaySentence> {
    if lines.is_empty() {
        return vec![sentence];
    }
    let mut sentences = Vec::new();
    if let HywaySentenceKind::Draw(drawing) = &mut sentence.kind {
        let unread = lines
            .iter()
            .filter(|line| !is_drawing_ending_read(drawing, line.trim()));
        sentences.extend(unread.map(|line| unknown(line)));
    } else if let Some(call) = call_mut(&mut sentence) {
        for line in lines {
            match parsed_rule(line.trim()) {
                Some(rule) => call.rules.push(rule),
                None => sentences.push(unknown(line)),
            }
        }
    } else {
        sentences.extend(lines.iter().map(|line| unknown(line)));
    }
    sentences.push(sentence);
    sentences
}

use super::{
    formatted_input, formatted_sentences, formatted_type, line_tree, tree_text, Line, QUESTION,
};
use crate::hyway::parsing::{captures, Part};
use Part::{Is, Longest, LongestWithout, OneOf};

/// The head of the logic, on a line of its own or before the first sentence.
const LOGIC_HEADS: [&str; 2] = ["How", "Then"];

/// An item's inputs, output, refusals and sentences.
#[derive(Default)]
struct Logic {
    inputs: Vec<Line>,
    provided: Vec<Line>,
    refusals: Vec<Line>,
    sentences: Vec<Line>,
}

/// The input a line gives, without its first word.
fn first_input(text: &str) -> Option<&str> {
    let [_, input] = captures(&[OneOf(&["Where ", "Given "]), Longest], text)?;
    (input.len() > 1 && input.starts_with('_')).then_some(input)
}

/// The input of an `And` line.
fn next_input(text: &str) -> Option<&str> {
    let name = [Is("And _"), LongestWithout("_")];
    let bare = captures::<1>(&[&name[..], &[Is("_")]].concat(), text).is_some();
    let typed = captures::<2>(&[&name[..], &[Is("_ is "), Longest]].concat(), text).is_some();
    (bare || typed).then(|| &text["And ".len()..])
}

/// The refusal of an `And` line.
fn next_refusal(text: &str) -> Option<&str> {
    let words = OneOf(&["when ", "unless "]);
    let refusal = [Is("And "), words, Longest, Is(" with \"")];
    let is_refusal = captures::<3>(&[&refusal[..], &[Longest]].concat(), text)
        .is_some_and(|[_, _, message]| message.ends_with('"'));
    is_refusal.then(|| &text["And ".len()..])
}

/// What a line says is provided: its type, as `hyway format` writes it, or the fields under it.
fn provided(text: &str) -> Option<String> {
    let mut words = ["Providing", "Gives"].iter();
    let provided = words.find_map(|word| text.strip_prefix(word))?;
    if provided == ":" {
        return Some("Providing:".to_owned());
    }
    let type_name = provided.strip_prefix(' ').filter(|name| !name.is_empty())?;
    let type_name = formatted_type(type_name.trim());
    let is_question = type_name.trim_matches('*') == QUESTION;
    let type_name = if is_question { QUESTION } else { &type_name };
    Some(format!("Providing {type_name}"))
}

/// The first or the next line of its kind, by whether there is one already.
fn headed<'w>(lines: &[Line], (first, next): (&'w str, &'w str)) -> &'w str {
    if lines.is_empty() {
        first
    } else {
        next
    }
}

impl Logic {
    /// Puts a line where it belongs: with what the item takes, provides or refuses, or with its
    /// sentences.
    fn add(&mut self, Line { text, inner }: Line) {
        let is_open = self.sentences.is_empty();
        let input = first_input(&text).or_else(|| next_input(&text).filter(|_| is_open));
        let refusal = text.strip_prefix("But refuses ");
        let refusal = refusal.filter(|refusal| !refusal.is_empty());
        let refusal = refusal.or_else(|| next_refusal(&text).filter(|_| is_open));
        if let Some(input) = input {
            let word = headed(&self.inputs, ("Where", "And"));
            let text = format!("{word} {}", formatted_input(input));
            self.inputs.push(Line { text, inner });
        } else if let Some(refusal) = refusal {
            let words = headed(&self.refusals, ("But refuses", "And"));
            let text = format!("{words} {refusal}");
            self.refusals.push(Line { text, inner });
        } else if let Some(text) = provided(&text) {
            self.provided.push(Line { text, inner });
        } else {
            let text = text.strip_prefix("Then ").unwrap_or(&text).to_owned();
            self.sentences.push(Line { text, inner });
        }
    }

    fn into_lines(self) -> Vec<Line> {
        let mut sentences = formatted_sentences(self.sentences);
        if let Some(first) = sentences.first_mut() {
            first.text.insert_str(0, "Then ");
        }
        [self.inputs, self.provided, self.refusals, sentences].concat()
    }
}

/// An item's inputs, output, refusals and sentences, in that order and in the words `hyway format`
/// writes: `Where` for `Given`, `Providing` for `Gives`, and one `Then`, on the first sentence.
pub fn formatted_logic(lines: &[&str]) -> String {
    let mut logic = Logic::default();
    for line in line_tree(lines) {
        if LOGIC_HEADS.contains(&line.text.as_str()) {
            logic.sentences.extend(line.inner);
        } else {
            logic.add(line);
        }
    }
    tree_text(&logic.into_lines())
}

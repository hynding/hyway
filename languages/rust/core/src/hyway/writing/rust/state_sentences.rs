use super::expression_writer::field_entry;
use super::item_writer::ItemWriter;
use super::{snake_name, LANGUAGE};
use crate::hyway::writing::change::change;
use crate::hyway::writing::drawn_expressions::stray_drawing;
use crate::hyway::writing::item_kinds::{is_creation, provided_type};
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    HywayExpression, HywayGuard, HywayGuardWord, HywayPair, HywaySentence,
    HywaySentenceKind as Kind, HywayTextPart,
};
use crate::patterns::naming_conventions::pascal_case;

fn is_word(text: &str) -> bool {
    let is_part = |character: char| character.is_ascii_alphanumeric() || character == '_';
    !text.is_empty() && text.chars().all(is_part)
}

/// One sentence as statements, without its guard.
impl ItemWriter<'_, '_> {
    pub(super) fn statements(&self, sentence: &HywaySentence) -> Written<Vec<String>> {
        let statement = match &sentence.kind {
            Kind::Refuse(message) => self.refusal_statement(message, None)?,
            Kind::Give(value) => format!("return {};", self.given_value(value)?),
            Kind::Let { name, value } => self.expressions.declaration(name, value)?,
            Kind::Unknown => {
                return Err(refusal(format!(
                    "hyway cannot read this sentence yet: \"{}\"",
                    sentence.text
                )))
            }
            Kind::Draw(_) => return Err(stray_drawing(self.scope, sentence)),
            _ if !self.is_transition() => return Err(self.stray(sentence)),
            Kind::Stop => match self.result() {
                result if result.is_empty() => "return;".to_owned(),
                result => format!("return {result};"),
            },
            Kind::Do { phrase, inputs } => self.do_statement(phrase, inputs)?,
            Kind::Emit { event, pairs } => self.emit_statement(event, pairs)?,
            Kind::Add { .. } | Kind::Set { .. } | Kind::When(_) | Kind::Each { .. } => {
                let change = change(self.scope, sentence)?;
                let change = change.ok_or_else(|| self.stray(sentence))?;
                return self.expressions.change_statements(&change);
            }
        };
        Ok(vec![statement])
    }

    /// The statement that refuses what an item was given: an `assert!` that what must hold does, or
    /// a `panic!` with no guard, with the refusal's message and each value in place. A message can
    /// hold a name on its own in braces; any other value is handed after it.
    pub(super) fn refusal_statement(
        &self,
        message: &[HywayTextPart],
        guard: Option<&HywayGuard>,
    ) -> Written {
        let held = guard.map(|guard| {
            let word = match guard.word {
                HywayGuardWord::When => HywayGuardWord::Unless,
                HywayGuardWord::Unless => HywayGuardWord::When,
            };
            self.expressions.condition(&guard.condition, word)
        });
        let held = held.transpose()?;
        let mut values = Vec::new();
        let mut text = String::new();
        for part in message {
            let (words, value) = self.message_part(part)?;
            text.push_str(&words);
            values.extend(value);
        }
        let macro_name = if held.is_some() { "assert" } else { "panic" };
        let mut inputs: Vec<String> = held.into_iter().collect();
        inputs.push(format!("\"{text}\""));
        inputs.extend(values);
        Ok(format!("{macro_name}!({});", inputs.join(", ")))
    }

    /// What a part of a message is in its text, and the value handed after the text, if any.
    fn message_part(&self, part: &HywayTextPart) -> Written<(String, Option<String>)> {
        let held = match part {
            HywayTextPart::Words(words) => return Ok((words.clone(), None)),
            HywayTextPart::Held(held) => held,
        };
        let value = self.expressions.value(held, "")?;
        Ok(if is_word(&value) {
            (format!("{{{value}}}"), None)
        } else {
            ("{}".to_owned(), Some(value))
        })
    }

    /// What a `give` hands back, as the item provides it; a transition that reports events gives
    /// nothing else.
    fn given_value(&self, value: &HywayExpression) -> Written {
        let item = self.scope.item;
        if self.is_eventful {
            return Err(refusal(format!(
                "hyway cannot write \"{}\" yet: it gives and reports events",
                item.phrase
            )));
        }
        let wanted = self.expressions.numbers.provided(item);
        self.expressions.given(value, provided_type(item), &wanted)
    }

    /// Another transition done to the state; one that reports events hands them on. One that starts
    /// a new state cannot be: there is one already, which a `do` changes.
    fn do_statement(&self, phrase: &str, inputs: &[HywayExpression]) -> Written {
        let items = &self.scope.game.items;
        let item = found(items.get(phrase), || format!("an item called \"{phrase}\""))?;
        if is_creation(item) {
            return Err(refusal(format!(
                "hyway cannot do \"{phrase}\" to a state: it starts a new one"
            )));
        }
        let values = self.expressions.inputs(phrase, inputs, &[])?.join(", ");
        let (state, name) = (
            self.expressions.state_name,
            self.expressions.item_name(item),
        );
        let call = format!("{state}.{name}({values})");
        Ok(if is_eventful(items, phrase) {
            format!("events.extend({call});")
        } else {
            format!("{call};")
        })
    }

    fn emit_statement(&self, event: &str, pairs: &[HywayPair]) -> Written {
        let events = self.events()?;
        let word = events.fields.iter().find(|field| field.name == event);
        let mut entries = Vec::with_capacity(pairs.len());
        for pair in pairs {
            let mut fields = word.into_iter().flat_map(|word| &word.fields);
            let field = fields.find(|field| field.name == pair.name);
            let type_name = field.map_or("", |field| &field.type_name);
            let written = field.and_then(|field| field.keys.get(LANGUAGE));
            let numbers = &self.expressions.numbers;
            let wanted = numbers.kept(type_name, written.map(String::as_str));
            let value = self.expressions.given(&pair.value, type_name, &wanted)?;
            entries.push(field_entry(snake_name(&pair.name), &value));
        }
        let type_name = self.expressions.type_name(&events.phrase);
        let name = format!("{type_name}::{}", pascal_case(event));
        Ok(if entries.is_empty() {
            format!("events.push({name});")
        } else {
            format!("events.push({name} {{ {} }});", entries.join(", "))
        })
    }
}

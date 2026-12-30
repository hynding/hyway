use super::board::drawing_code;
use super::item_writer::ItemWriter;
use super::text_code;
use crate::hyway::writing::item_kinds::{is_creation, is_stateful, provided_type};
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    HywayExpression, HywayItem, HywayPair, HywaySentence, HywaySentenceKind as Kind,
};
use crate::patterns::naming_conventions::camel_case;

/// One sentence as statements, without its guard.
impl ItemWriter<'_, '_> {
    pub(super) fn statements(&self, sentence: &HywaySentence) -> Written<Vec<String>> {
        match &sentence.kind {
            Kind::Give(value) => Ok(vec![format!("return {};", self.given_value(value)?)]),
            Kind::Let { name, value } => Ok(vec![self.expressions.declaration(name, value)?]),
            Kind::Refuse(message) => {
                let text = text_code(message, |held| self.expressions.value(held, ""))?;
                Ok(vec![format!("throw new RangeError({text});")])
            }
            Kind::Unknown => Err(refusal(format!(
                "hyway cannot read this sentence yet: \"{}\"",
                sentence.text
            ))),
            Kind::Draw(drawing) => {
                let drawn = (sentence, &**drawing);
                Ok(vec![drawing_code(&self.expressions, self.page, drawn)?])
            }
            _ if !self.is_stepped() => Err(self.stray(sentence)),
            Kind::Stop => Ok(vec![format!("return {};", self.result())]),
            Kind::Do { phrase, inputs } => self.do_statements(phrase, inputs),
            Kind::Emit { event, pairs } => Ok(vec![self.emit_statement(event, pairs)?]),
            Kind::Add { .. } | Kind::Set { .. } | Kind::When(_) | Kind::Each { .. } => {
                let name = &self.state_name;
                let entry = self.entry(sentence)?.unwrap_or_default();
                Ok(vec![format!("{name} = {{ ...{name}, {entry} }};")])
            }
        }
    }

    /// What a `give` hands back: the state of a transition, whose yes or no is not written.
    fn given_value(&self, value: &HywayExpression) -> Written {
        let item = self.scope.item;
        if is_stateful(item) {
            return Ok(self.result());
        }
        self.expressions.value(value, provided_type(item))
    }

    /// The item a `do` names. Fails when there is none, and when it starts a new state: there is
    /// one already, which a `do` changes.
    fn done_item(&self, phrase: &str) -> Written<&HywayItem> {
        let item = self.scope.game.items.get(phrase);
        let item = found(item, || format!("an item called \"{phrase}\""))?;
        if is_creation(item) {
            return Err(refusal(format!(
                "hyway cannot do \"{phrase}\" to a state: it starts a new one"
            )));
        }
        Ok(item)
    }

    /// Another transition done to the state; one that reports events hands them on.
    fn do_statements(&self, phrase: &str, inputs: &[HywayExpression]) -> Written<Vec<String>> {
        let state = &self.state_name;
        let name = self.expressions.item_name(self.done_item(phrase)?);
        let mut values = self.expressions.inputs(phrase, inputs, &[])?;
        values.insert(0, state.clone());
        let call = format!("{name}({})", values.join(", "));
        if !is_eventful(&self.scope.game.items, phrase) {
            return Ok(vec![format!("{state} = {call};")]);
        }
        let result = format!("{}Result", camel_case(phrase));
        Ok(vec![
            format!("const {result} = {call};"),
            format!("{state} = {result}.state;"),
            format!("events.push(...{result}.events);"),
        ])
    }

    fn emit_statement(&self, event: &str, pairs: &[HywayPair]) -> Written {
        let mut words = self.events()?.fields.iter();
        let types = words.find(|word| word.name == event).map(|word| &word.keys);
        let mut keys = vec![format!("type: \"{}\"", camel_case(event))];
        for pair in pairs {
            let type_name = types.and_then(|types| types.get(&pair.name));
            let type_name = type_name.map_or("", String::as_str);
            keys.push(self.expressions.pair(&pair.name, &pair.value, type_name)?);
        }
        Ok(format!("events.push({{ {} }});", keys.join(", ")))
    }
}

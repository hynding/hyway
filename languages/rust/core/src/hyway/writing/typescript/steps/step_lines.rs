use super::expected_lines;
use super::parsing_names::{table_reader, OPTIONS_READER};
use crate::hyway::writing::change::change;
use crate::hyway::writing::item_kinds::is_creation;
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::steps::{is_held_in_world, table_cell, GameSteps, StepPlan};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::{change_entry, ExpressionWriter};
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    type_names, HywayExpression, HywayGuardWord, HywaySentence, HywaySentenceKind as Kind,
    HywayStepLine, HywayStepLineKind as Line,
};
use crate::patterns::naming_conventions::camel_case;

const GAME: &str = "this.game";
const WORLD: &str = "this";

/// A refusal of a line hyway cannot write yet.
fn unwritten<T>(text: &str) -> Written<T> {
    Err(refusal(format!(
        "hyway cannot write the step line \"{text}\" yet"
    )))
}

/// Writes the lines of one step's meaning as TypeScript, reading the game through the world.
pub struct StepLines<'e, 's, 'g> {
    steps: &'e GameSteps<'g>,
    plan: &'e StepPlan<'s>,
    expressions: ExpressionWriter<'e, 's>,
}

impl<'e, 's, 'g> StepLines<'e, 's, 'g> {
    pub fn new(steps: &'e GameSteps<'g>, plan: &'e StepPlan<'s>) -> Self {
        Self {
            steps,
            plan,
            expressions: ExpressionWriter::new(&plan.scope, GAME, &format!("{GAME}.options")),
        }
    }

    /// The lines as code. Fails for a line hyway cannot write yet.
    pub fn lines(&self, lines: &[HywayStepLine]) -> Written<Vec<String>> {
        let mut written = Vec::new();
        for line in lines {
            written.extend(self.line(line)?);
        }
        Ok(written)
    }

    fn line(&self, line: &HywayStepLine) -> Written<Vec<String>> {
        match &line.kind {
            Line::Sentence(sentence) => Ok(vec![self.sentence(sentence)?]),
            Line::Each { name, list, lines } => self.each(name, list, lines),
            Line::Expect {
                is_negated,
                condition,
            } => {
                let word = if *is_negated {
                    HywayGuardWord::Unless
                } else {
                    HywayGuardWord::When
                };
                let steps = (self.steps, self.plan);
                expected_lines(steps, &self.expressions, (condition, word))
            }
            Line::Present(name) => self.present(name),
            Line::Refused { sentence, message } => Ok(vec![self.refused(sentence, message)?]),
            Line::Fill(_) => Ok(vec![format!("{WORLD}.options = {OPTIONS_READER}(table);")]),
            Line::Table { name, type_name } => Ok(vec![self.table(name, type_name)?]),
            Line::Written { .. } => Ok(Vec::new()),
            Line::Native | Line::Unknown => unwritten(&line.text),
        }
    }

    fn table(&self, name: &str, type_name: &str) -> Written {
        self.plan.scope.set_local(name, type_name);
        let reader = table_reader(table_cell(&self.plan.scope, type_name)?);
        Ok(format!("const {} = {reader}(table);", camel_case(name)))
    }

    fn sentence(&self, sentence: &HywaySentence) -> Written {
        if sentence.guard.is_some() {
            return unwritten(&sentence.text);
        }
        match &sentence.kind {
            Kind::Let { name, value } => self.named(name, value),
            Kind::Do { phrase, inputs } => self.done(phrase, inputs),
            Kind::Set { field, value } => self.set(field, value),
            Kind::Add { .. } => {
                let added = change(&self.plan.scope, sentence)?;
                let Some(added) = added else {
                    return unwritten(&sentence.text);
                };
                let entry = change_entry(&self.expressions, GAME, &added)?;
                Ok(format!("{WORLD}.state = {{ ...{GAME}, {entry} }};"))
            }
            _ => unwritten(&sentence.text),
        }
    }

    /// A name given a value: kept in the world when another step reads it, else the step's own.
    fn named(&self, name: &str, value: &HywayExpression) -> Written {
        if self.steps.kept_name(name).is_none() {
            return self.expressions.declaration(name, value);
        }
        let written = self.expressions.value(value, "")?;
        let scope = &self.plan.scope;
        scope.set_local(name, &type_of(scope, value)?);
        Ok(format!("{WORLD}.{} = {written};", camel_case(name)))
    }

    /// A transition: the world takes the state it gives, and its events when it reports any.
    fn done(&self, phrase: &str, inputs: &[HywayExpression]) -> Written {
        let call = self.state_call(phrase, inputs)?;
        Ok(if is_eventful(&self.steps.game.items, phrase) {
            format!("({{ state: {WORLD}.state, events: {WORLD}.events }} = {call});")
        } else {
            format!("{WORLD}.state = {call};")
        })
    }

    /// A call of a transition or a creation. A creation has no state yet to read: its fields come
    /// from the world.
    fn state_call(&self, phrase: &str, inputs: &[HywayExpression]) -> Written {
        let game = self.steps.game;
        let item = found(game.items.get(phrase), || {
            format!("an item called \"{phrase}\"")
        })?;
        let mut given = self.expressions.inputs(phrase, inputs, &[])?;
        if is_creation(item) {
            let held = inputs.iter().map(|input| is_held_in_world(game, input));
            let held = given.iter_mut().zip(held);
            for (value, name) in held.filter_map(|(value, name)| Some((value, name?))) {
                *value = format!("{WORLD}.{}", camel_case(name));
            }
        } else {
            given.insert(0, GAME.to_owned());
        }
        let name = self.expressions.item_name(item);
        Ok(format!("{name}({})", given.join(", ")))
    }

    fn refused(&self, sentence: &HywaySentence, message: &str) -> Written {
        let Kind::Do { phrase, inputs } = &sentence.kind else {
            return unwritten(&sentence.text);
        };
        let call = self.state_call(phrase, inputs)?;
        let text = camel_case(message);
        let message = if text == "message" {
            text
        } else {
            format!("message: {text}")
        };
        Ok(format!(
            "assert.throws(() => {call}, {{ name: \"RangeError\", {message} }});"
        ))
    }

    fn set(&self, field: &str, value: &HywayExpression) -> Written {
        let mut fields = self.steps.game.state.fields.iter();
        let field = found(fields.find(|other| other.name == field), || {
            format!("the field \"{field}\" of the state")
        })?;
        let entry = self
            .expressions
            .pair(&field.name, value, &field.type_name)?;
        Ok(format!("{WORLD}.state = {{ ...{GAME}, {entry} }};"))
    }

    fn each(
        &self,
        name: &str,
        list: &HywayExpression,
        lines: &[HywayStepLine],
    ) -> Written<Vec<String>> {
        let scope = &self.plan.scope;
        let local = camel_case(name);
        scope.set_local(name, type_names::item(&type_of(scope, list)?));
        let start = if let HywayExpression::Range { from, to } = list {
            let from = self.expressions.value(from, "")?;
            let to = self.expressions.value(to, "")?;
            format!("for (let {local} = {from}; {local} < {to}; {local} += 1) {{")
        } else {
            let list = self.expressions.value(list, "")?;
            format!("for (const {local} of {list}) {{")
        };
        let mut written = vec![start];
        written.extend(self.lines(lines)?);
        written.push("}".to_owned());
        Ok(written)
    }

    /// `name is not nothing`: from here on the step reads the name as the value that is there.
    fn present(&self, name: &str) -> Written<Vec<String>> {
        let scope = &self.plan.scope;
        let local = camel_case(name);
        let expression = HywayExpression::Name(name.to_owned());
        let value = self.expressions.value(&expression, "")?;
        let type_name = type_of(scope, &expression)?;
        scope.set_local(name, type_names::present(&type_name));
        let mut lines = Vec::new();
        if value != local {
            lines.push(format!("const {local} = {value};"));
        }
        lines.push(format!("assert.ok({local} !== null);"));
        Ok(lines)
    }
}

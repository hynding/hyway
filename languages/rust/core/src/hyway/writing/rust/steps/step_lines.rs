use std::cell::Cell;

use super::parsing_names::{table_reader, OPTIONS_READER, REFUSAL};
use super::{Expectations, GAME, WORLD};
use crate::hyway::writing::change::change;
use crate::hyway::writing::item_kinds::is_creation;
use crate::hyway::writing::rust::{snake_name, ExpressionWriter, ListItem, LANGUAGE, UNREAD};
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::steps::{
    is_held_in_world, is_mentioned, table_cell, GameSteps, Placeholder,
    PlaceholderSource as Source, StepPlan,
};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{
    type_names, HywayExpression, HywayGuardWord, HywayItem, HywaySentence,
    HywaySentenceKind as Kind, HywayStepLine, HywayStepLineKind as Line,
};

/// The type a run of whole numbers counts in.
const COUNT_TYPE: &str = "usize";

/// A refusal of a line hyway cannot write yet.
fn unwritten<T>(text: &str) -> Written<T> {
    Err(refusal(format!(
        "hyway cannot write the step line \"{text}\" yet"
    )))
}

/// The Rust number type a placeholder's source keeps its value, or its items, in; "" where it is
/// not a number or is not known.
fn kept_in(expressions: &ExpressionWriter, source: &Source) -> Written {
    let numbers = &expressions.numbers;
    let game = expressions.scope.game;
    match source {
        Source::Written(_) => Ok(String::new()),
        Source::Input { phrase, index } => {
            let taken = numbers.taken(phrase).into_iter().nth(*index);
            Ok(taken.unwrap_or_default())
        }
        Source::Field { owner: "", name } => Ok(numbers.member(&game.state, name)),
        Source::Field { owner, name } => {
            let owner = game.items.get(owner);
            Ok(owner.map_or_else(String::new, |owner| numbers.member(owner, name)))
        }
        Source::Like(expression) => numbers.natural(expression),
        Source::LikeItem(list) => numbers.item_type(list),
        Source::Count => Ok(COUNT_TYPE.to_owned()),
        Source::Items(of) => kept_in(expressions, of),
        Source::Inner { name, list, of } => {
            let is_lent = true;
            let item = ListItem {
                name,
                list,
                is_lent,
            };
            let kept = expressions.with_item(item, || kept_in(expressions, of))?;
            Ok(kept.1)
        }
    }
}

/// Writes the lines of one step's meaning as Rust, reading the game through the variable `game` and
/// the rest of the world through `world`.
pub struct StepLines<'e, 's, 'g> {
    steps: &'e GameSteps<'g>,
    plan: &'e StepPlan<'s>,
    expressions: ExpressionWriter<'e, 's>,
    /// Whether a line written so far changes the game, so that it must be borrowed to change.
    is_changing: Cell<bool>,
}

impl<'e, 's, 'g> StepLines<'e, 's, 'g> {
    /// Fails for a placeholder held against something the game does not know.
    pub fn new(steps: &'e GameSteps<'g>, plan: &'e StepPlan<'s>) -> Written<Self> {
        let expressions = ExpressionWriter::new(&plan.scope, GAME, &format!("{GAME}.options"));
        for kept in &steps.kept {
            expressions.ownership.lend(&kept.name);
        }
        for placeholder in &plan.placeholders {
            let kept = kept_in(&expressions, &placeholder.source)?;
            expressions
                .numbers
                .set_local(placeholder.name, kept.clone());
            expressions.numbers.set_local_items(placeholder.name, kept);
        }
        Ok(Self {
            steps,
            plan,
            expressions,
            is_changing: Cell::new(false),
        })
    }

    /// Whether a line written so far changes the game.
    pub fn is_changing(&self) -> bool {
        self.is_changing.get()
    }

    /// The type a step's function takes the placeholder as: its number type, or a text.
    pub fn parameter_type(&self, placeholder: &Placeholder) -> Written {
        if !type_names::is_number(&placeholder.type_name) {
            return Ok("String".to_owned());
        }
        let kept = kept_in(&self.expressions, &placeholder.source)?;
        Ok(if kept.is_empty() {
            self.expressions.numbers.kept(&placeholder.type_name, None)
        } else {
            kept
        })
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
        let only = |line: String| Ok(vec![line]);
        match &line.kind {
            Line::Sentence(sentence) => self.sentence(sentence),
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
                let expectations = Expectations {
                    steps: self.steps,
                    plan: self.plan,
                    expressions: &self.expressions,
                };
                only(expectations.expected(condition, word)?)
            }
            Line::Present(name) => only(self.present(name)?),
            Line::Refused { sentence, message } => only(self.refused(sentence, message)?),
            Line::Fill(_) => only(format!("{WORLD}.options = {OPTIONS_READER}(step);")),
            Line::Table { name, type_name } => only(self.table(name, type_name)?),
            Line::Written { .. } => Ok(Vec::new()),
            Line::Native | Line::Unknown => unwritten(&line.text),
        }
    }

    fn table(&self, name: &str, type_name: &str) -> Written {
        self.plan.scope.set_local(name, type_name);
        let reader = table_reader(table_cell(&self.plan.scope, type_name)?);
        Ok(format!("let {} = {reader}(step);", snake_name(name)))
    }

    fn sentence(&self, sentence: &HywaySentence) -> Written<Vec<String>> {
        if sentence.guard.is_some() {
            return unwritten(&sentence.text);
        }
        match &sentence.kind {
            Kind::Let { name, value } => Ok(vec![self.named(name, value)?]),
            Kind::Do { phrase, inputs } => self.done(phrase, inputs),
            Kind::Set { field, value } => Ok(vec![self.set(field, value)?]),
            Kind::Add { .. } => {
                let added = change(&self.plan.scope, sentence)?;
                let Some(added) = added else {
                    return unwritten(&sentence.text);
                };
                self.is_changing.set(true);
                self.expressions.change_statements(&added)
            }
            _ => unwritten(&sentence.text),
        }
    }

    /// A name given a value: kept in the world when another step reads it, else the step's own.
    fn named(&self, name: &str, value: &HywayExpression) -> Written {
        if self.steps.kept_name(name).is_none() {
            return self.expressions.declaration(name, value);
        }
        let written = self.expressions.given(value, "", "")?;
        let scope = &self.plan.scope;
        scope.set_local(name, &type_of(scope, value)?);
        Ok(format!("{WORLD}.{} = Some({written});", snake_name(name)))
    }

    /// The game's item called `phrase`.
    fn item(&self, phrase: &str) -> Written<&HywayItem> {
        found(self.steps.game.items.get(phrase), || {
            format!("an item called \"{phrase}\"")
        })
    }

    /// A transition: a method of the game, whose events the world takes when it reports any.
    fn done(&self, phrase: &str, inputs: &[HywayExpression]) -> Written<Vec<String>> {
        let item = self.item(phrase)?;
        let is_eventful = is_eventful(&self.steps.game.items, phrase);
        if is_creation(item) {
            let call = self.created(phrase, inputs)?;
            return Ok(if is_eventful {
                vec![
                    format!("let (state, reported) = {call};"),
                    format!("{WORLD}.state = Some(state);"),
                    format!("{WORLD}.events = reported;"),
                ]
            } else {
                vec![format!("{WORLD}.state = Some({call});")]
            });
        }
        self.is_changing.set(true);
        let given = self.expressions.inputs(phrase, inputs, &[])?.join(", ");
        let name = self.expressions.item_name(item);
        let taken = if is_eventful {
            format!("{WORLD}.events = ")
        } else {
            String::new()
        };
        Ok(vec![format!("{taken}{GAME}.{name}({given});")])
    }

    /// A new state. There is none yet to read: its fields come from the world.
    fn created(&self, phrase: &str, inputs: &[HywayExpression]) -> Written {
        let game = self.steps.game;
        let item = self.item(phrase)?;
        let ownership = &self.expressions.ownership;
        let mut given = self.expressions.inputs(phrase, inputs, &[])?;
        for ((value, input), expected) in given.iter_mut().zip(inputs).zip(&item.inputs) {
            let Some(name) = is_held_in_world(game, input) else {
                continue;
            };
            let held = format!("{WORLD}.{}", snake_name(name));
            *value = if ownership.is_copied(&expected.type_name) {
                held
            } else if ownership.is_lent(item, expected) {
                format!("&{held}")
            } else {
                format!("{held}.clone()")
            };
        }
        let type_name = self.expressions.type_name(&game.state.phrase);
        let name = self.expressions.item_name(item);
        Ok(format!("{type_name}::{name}({})", given.join(", ")))
    }

    fn refused(&self, sentence: &HywaySentence, message: &str) -> Written {
        let Kind::Do { phrase, inputs } = &sentence.kind else {
            return unwritten(&sentence.text);
        };
        let (call, message) = (self.created(phrase, inputs)?, snake_name(message));
        Ok(format!("assert_eq!({REFUSAL}(|| {call}), {message});"))
    }

    fn set(&self, field: &str, value: &HywayExpression) -> Written {
        let state = &self.steps.game.state;
        let field = found(
            state.fields.iter().find(|other| other.name == field),
            || format!("the field \"{field}\" of the state"),
        )?;
        let wanted = self.expressions.numbers.member(state, &field.name);
        let value = self.expressions.given(value, &field.type_name, &wanted)?;
        // A list kept in a collection of its own is gathered into it.
        let is_own = field.keys.contains_key(LANGUAGE);
        let gathered = if is_own && type_names::is_list(&field.type_name) {
            ".into_iter().collect()"
        } else {
            ""
        };
        self.is_changing.set(true);
        let field = snake_name(&field.name);
        Ok(format!("{GAME}.{field} = {value}{gathered};"))
    }

    fn each(
        &self,
        name: &str,
        list: &HywayExpression,
        lines: &[HywayStepLine],
    ) -> Written<Vec<String>> {
        let scope = &self.plan.scope;
        let ExpressionWriter {
            numbers, ownership, ..
        } = &self.expressions;
        let list_type = type_of(scope, list)?;
        scope.set_local(name, type_names::item(&list_type));
        numbers.set_local(name, numbers.item_type(list)?);
        // A list of the state stays there, so its items are lent.
        let is_lent = ownership.is_cloned(list)? && !ownership.is_borrowed(list);
        let is_item_copied = ownership.is_copied(type_names::item(&list_type));
        if is_lent && !is_item_copied {
            ownership.lend(name);
        }
        let items = if let HywayExpression::Range { from, to } = list {
            let from = self.expressions.value(from, "")?;
            format!("{from}..{}", self.expressions.value(to, "")?)
        } else {
            let items = self.expressions.value(list, "")?;
            format!("{}{items}", if is_lent { "&" } else { "" })
        };
        let inner = self.lines(lines)?;
        let name = snake_name(name);
        let is_read = is_mentioned(&inner.join("\n"), &name);
        let name = match (is_read, is_lent && is_item_copied) {
            (false, _) => UNREAD.to_owned(),
            (true, true) => format!("&{name}"),
            (true, false) => name,
        };
        let mut written = vec![format!("for {name} in {items} {{")];
        written.extend(inner);
        written.push("}".to_owned());
        Ok(written)
    }

    /// `name is not nothing`: from here on the step reads the name as the value that is there.
    fn present(&self, name: &str) -> Written {
        let scope = &self.plan.scope;
        let expression = HywayExpression::Name(name.to_owned());
        let value = self.expressions.value(&expression, "")?;
        let type_name = type_of(scope, &expression)?;
        scope.set_local(name, type_names::present(&type_name));
        let local = snake_name(name);
        Ok(format!(
            "let {local} = {value}.expect(\"{name} is nothing\");"
        ))
    }
}

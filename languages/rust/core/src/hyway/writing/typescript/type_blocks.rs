use super::{doc_lines, ExpressionWriter, DEFAULT_RESULT, INDENT, RESULT};
use crate::hyway::writing::constants::{constants, own_constants, Constant};
use crate::hyway::writing::default_expressions::default_expressions;
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS, OPTIONS, SHAPE, STATE};
use crate::hyway::writing::sentences::is_eventful;
use crate::hyway::writing::{Game, Written};
use crate::hyway::{type_names, HywayField, HywayItem};
use crate::patterns::naming_conventions::camel_case;

const DEFAULTS_DOC: &str =
    "The options a game has unless told otherwise; spread them under the ones to change.";

/// Writes the types a game file defines as TypeScript: a choice as a union of its words, the
/// options, shapes and the state as interfaces, the events as a union of objects told apart by
/// `type`, the options' defaults as a constant, and what a transition with events returns.
struct TypeWriter<'a> {
    game: &'a Game,
    expressions: &'a ExpressionWriter<'a, 'a>,
}

/// Each constant as its lines, then each type, in the order the game file defines them.
pub fn type_blocks(game: &Game, expressions: &ExpressionWriter) -> Written<Vec<String>> {
    let writer = TypeWriter { game, expressions };
    let mut blocks = Vec::new();
    for constant in constants(game)? {
        blocks.push(writer.constant_lines(&constant)?);
    }
    for item in &game.file.items {
        blocks.extend(writer.item_blocks(item)?);
    }
    Ok(blocks.into_iter().map(|lines| lines.join("\n")).collect())
}

/// Each constant among a page's own `items` as its lines.
pub fn constant_blocks(
    expressions: &ExpressionWriter,
    items: &[HywayItem],
) -> Written<Vec<String>> {
    let game = expressions.scope.game;
    let writer = TypeWriter { game, expressions };
    let constants = own_constants(game, items)?;
    let blocks = constants
        .iter()
        .map(|constant| Ok(writer.constant_lines(constant)?.join("\n")));
    blocks.collect()
}

impl TypeWriter<'_> {
    /// The types one item of the game file is written as.
    fn item_blocks(&self, item: &HywayItem) -> Written<Vec<Vec<String>>> {
        Ok(match item.kind.as_str() {
            CHOICE => vec![self.choice_lines(item)],
            OPTIONS => vec![self.shape_lines(item), self.defaults_lines(item)?],
            EVENTS => vec![self.events_lines(item)],
            STATE => std::iter::once(self.shape_lines(item))
                .chain(self.result_lines())
                .collect(),
            SHAPE => vec![self.shape_lines(item)],
            _ => Vec::new(),
        })
    }

    fn constant_lines(&self, constant: &Constant) -> Written<Vec<String>> {
        let export = if constant.is_public { "export " } else { "" };
        let declared = format!("{export}const {}", constant.name);
        let mut lines = doc_lines(constant.description, "");
        let type_name = self.expressions.type_name(constant.type_name);
        if let Some(made) = constant.made {
            let held = self.expressions.value(made, "")?;
            lines.push(format!("{declared}: {type_name} = {held};"));
            return Ok(lines);
        }
        if constant.rows.is_empty() {
            lines.push(format!("{declared} = {};", constant.value));
            return Ok(lines);
        }
        lines.push(format!("{declared}: readonly {type_name} = ["));
        for row in &constant.rows {
            lines.push(format!("{INDENT}{},", self.expressions.value(row, "")?));
        }
        lines.push("];".to_owned());
        Ok(lines)
    }

    /// The type's doc comment, then its declaration from `export` to `rest`.
    fn declared(&self, item: &HywayItem, keyword: &str, rest: &str) -> Vec<String> {
        let name = self.expressions.type_name(&item.phrase);
        let mut lines = doc_lines(&item.description, "");
        lines.push(format!("export {keyword} {name}{rest}"));
        lines
    }

    fn choice_lines(&self, item: &HywayItem) -> Vec<String> {
        let words: Vec<String> = item
            .fields
            .iter()
            .map(|word| format!("\"{}\"", camel_case(&word.name)))
            .collect();
        self.declared(item, "type", &format!(" = {};", words.join(" | ")))
    }

    /// A field's name and type.
    fn field(&self, field: &HywayField) -> String {
        let type_name = self.expressions.type_name(&field.type_name);
        format!("{}: {type_name}", camel_case(&field.name))
    }

    fn shape_lines(&self, item: &HywayItem) -> Vec<String> {
        let mut lines = self.declared(item, "interface", " {");
        for field in &item.fields {
            let about = field.keys.get("about").map(std::slice::from_ref);
            lines.extend(doc_lines(about.unwrap_or_default(), INDENT));
            lines.push(format!("{INDENT}{};", self.field(field)));
        }
        lines.push("}".to_owned());
        lines
    }

    /// The value each option has unless a caller says otherwise.
    fn defaults_lines(&self, item: &HywayItem) -> Written<Vec<String>> {
        let phrase = &item.phrase;
        let constant = &self.game.map.naming.constant;
        let name = constant.name(&format!("default {phrase}"));
        let type_name = self.expressions.type_name(phrase);
        let mut lines = vec![
            format!("/** {DEFAULTS_DOC} */"),
            format!("export const {name}: {type_name} = {{"),
        ];
        for field in &item.fields {
            let item_type = type_names::item(&field.type_name);
            let values: Written<Vec<_>> = default_expressions(field)?
                .iter()
                .map(|value| self.expressions.value(value, item_type))
                .collect();
            let mut value = values?.join(", ");
            if type_names::is_list(&field.type_name) {
                value = format!("[{value}]");
            }
            lines.push(format!("{INDENT}{}: {value},", camel_case(&field.name)));
        }
        lines.push("};".to_owned());
        Ok(lines)
    }

    fn events_lines(&self, item: &HywayItem) -> Vec<String> {
        let mut lines = self.declared(item, "type", " =");
        for event in &item.fields {
            let mut pairs = vec![format!("type: \"{}\"", camel_case(&event.name))];
            pairs.extend(event.fields.iter().map(|field| self.field(field)));
            lines.push(format!("{INDENT}| {{ {} }}", pairs.join("; ")));
        }
        if let Some(last) = lines.last_mut() {
            last.push(';');
        }
        lines
    }

    /// What a transition that reports events returns, when the game has one.
    fn result_lines(&self) -> Option<Vec<String>> {
        let Game { items, names, .. } = self.game;
        let events = self.game.events()?;
        let is_reporting = items.iter().any(|item| is_eventful(items, &item.phrase));
        is_reporting.then(|| {
            let name = names.get(RESULT).map_or(DEFAULT_RESULT, String::as_str);
            let state = self.expressions.type_name(&self.game.state.phrase);
            let list = type_names::list(&events.phrase);
            let events = self.expressions.type_name(&list);
            vec![
                format!("export interface {name} {{"),
                format!("{INDENT}state: {state};"),
                format!("{INDENT}events: {events};"),
                "}".to_owned(),
            ]
        })
    }
}

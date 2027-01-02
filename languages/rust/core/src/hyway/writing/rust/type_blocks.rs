use super::{derives, snake_name, variant, ExpressionWriter, INDENT, LANGUAGE};
use crate::hyway::writing::constants::{constants, Constant};
use crate::hyway::writing::default_expressions::default_expressions;
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS, OPTIONS, SHAPE, STATE};
use crate::hyway::writing::{refusal, Game, Written};
use crate::hyway::{type_names, HywayExpression, HywayField, HywayItem};
use crate::patterns::naming_conventions::pascal_case;

/// How a number is turned into another type.
const TURNED: [&str; 2] = ["::from(", "::try_from("];

/// Writes the types a game file defines as Rust: a choice as an enum of its words, the options,
/// shapes and the state as structs with public fields, the events as an enum whose variants carry
/// their fields, and the options' defaults as `Default`.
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
        match item.kind.as_str() {
            CHOICE => blocks.push(writer.enum_lines(item, variant)),
            EVENTS => blocks.push(writer.enum_lines(item, |event| writer.event_variant(event))),
            STATE | SHAPE => blocks.push(writer.struct_lines(item)),
            OPTIONS => blocks.extend([writer.struct_lines(item), writer.default_lines(item)?]),
            _ => {}
        }
    }
    Ok(blocks.into_iter().map(|lines| lines.join("\n")).collect())
}

fn doc_lines(description: &[String]) -> Vec<String> {
    description
        .iter()
        .map(|line| format!("/// {line}"))
        .collect()
}

impl TypeWriter<'_> {
    fn constant_lines(&self, constant: &Constant) -> Written<Vec<String>> {
        let public = if constant.is_public { "pub " } else { "" };
        let declared = format!("{public}const {}", constant.name);
        let item_type = type_names::item(constant.type_name);
        let type_name = self.expressions.type_name(item_type);
        let mut lines = doc_lines(constant.description);
        if let Some(made) = constant.made {
            let held = self.held(constant, made)?;
            lines.push(format!("{declared}: {type_name} = {held};"));
            return Ok(lines);
        }
        if constant.rows.is_empty() {
            lines.push(format!("{declared}: {type_name} = {};", constant.value));
            return Ok(lines);
        }
        lines.push(format!(
            "{declared}: [{type_name}; {}] = [",
            constant.rows.len()
        ));
        for row in &constant.rows {
            lines.push(format!("{INDENT}{},", self.held(constant, row)?));
        }
        lines.push("];".to_owned());
        Ok(lines)
    }

    /// What a constant holds. Fails where a number in it would be turned into another type, which
    /// Rust does only while a game runs.
    fn held(&self, constant: &Constant, held: &HywayExpression) -> Written {
        let code = self.expressions.value(held, "")?;
        if TURNED.iter().any(|turned| code.contains(turned)) {
            return Err(refusal(format!(
                "hyway cannot write \"{}\" in rust: a constant cannot turn a whole number into another type",
                constant.phrase
            )));
        }
        Ok(code)
    }

    /// The type's doc comment and derives, then its declaration up to its opening brace.
    fn declared(&self, item: &HywayItem, keyword: &str) -> Vec<String> {
        let name = self.expressions.type_name(&item.phrase);
        let mut lines = doc_lines(&item.description);
        lines.push(format!(
            "#[derive({})]",
            derives(self.game, item).join(", ")
        ));
        lines.push(format!("pub {keyword} {name} {{"));
        lines
    }

    /// A field's name and type.
    fn field(&self, field: &HywayField) -> String {
        let own = field.keys.get(LANGUAGE).cloned();
        let type_name = own.unwrap_or_else(|| self.expressions.type_name(&field.type_name));
        format!("{}: {type_name}", snake_name(&field.name))
    }

    /// An event as a variant: its name alone, or with the fields it carries.
    fn event_variant(&self, event: &HywayField) -> String {
        let name = pascal_case(&event.name);
        if event.fields.is_empty() {
            return name;
        }
        let fields: Vec<_> = event.fields.iter().map(|field| self.field(field)).collect();
        format!("{name} {{ {} }}", fields.join(", "))
    }

    fn enum_lines(&self, item: &HywayItem, variant: impl Fn(&HywayField) -> String) -> Vec<String> {
        let mut lines = self.declared(item, "enum");
        let variants = item.fields.iter().map(variant);
        lines.extend(variants.map(|variant| format!("{INDENT}{variant},")));
        lines.push("}".to_owned());
        lines
    }

    fn struct_lines(&self, item: &HywayItem) -> Vec<String> {
        let mut lines = self.declared(item, "struct");
        for field in &item.fields {
            let about = field.keys.get("about");
            lines.extend(about.map(|about| format!("{INDENT}/// {about}")));
            lines.push(format!("{INDENT}pub {},", self.field(field)));
        }
        lines.push("}".to_owned());
        lines
    }

    /// The value each option has unless a caller says otherwise.
    fn default_lines(&self, item: &HywayItem) -> Written<Vec<String>> {
        let type_name = self.expressions.type_name(&item.phrase);
        let mut lines = vec![
            format!("impl Default for {type_name} {{"),
            format!("{INDENT}fn default() -> Self {{"),
            format!("{INDENT}{INDENT}Self {{"),
        ];
        for field in &item.fields {
            let item_type = type_names::item(&field.type_name);
            let written = field.keys.get(LANGUAGE).map(String::as_str);
            let wanted = self.expressions.numbers.kept(item_type, written);
            let values: Written<Vec<_>> = default_expressions(field)?
                .iter()
                .map(|value| self.expressions.given(value, item_type, &wanted))
                .collect();
            let mut value = values?.join(", ");
            if type_names::is_list(&field.type_name) {
                value = format!("vec![{value}]");
            }
            let indent = INDENT.repeat(3);
            lines.push(format!("{indent}{}: {value},", snake_name(&field.name)));
        }
        lines.push(format!("{INDENT}{INDENT}}}"));
        lines.push(format!("{INDENT}}}"));
        lines.push("}".to_owned());
        Ok(lines)
    }
}

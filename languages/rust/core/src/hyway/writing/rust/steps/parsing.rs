use super::parsing_names::{
    reader, splitter, table_reader, writer, OPTIONS_READER, REFUSAL, ROWS_READER,
};
use super::{option_read, shape_table};
use crate::hyway::type_names::{COUNT, INTEGER, NUMBER};
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS};
use crate::hyway::writing::rust::{snake_name, ExpressionWriter, LANGUAGE};
use crate::hyway::writing::steps::{
    is_named_shape, pattern_parts, with_article, written_word, FormKind, GameSteps, ParsingEntry,
};
use crate::hyway::writing::Written;
use crate::hyway::{HywayField, HywayItem};
use crate::patterns::naming_conventions::pascal_case;

/// A refusal is a panic, whose message is a text of its own when it holds a value.
const REFUSAL_LINES: [&str; 11] = [
    "/// Gives the message that making something is refused with.",
    "pub fn refusal_message<Made>(make: impl FnOnce() -> Made) -> String {",
    "let Err(refusal) = catch_unwind(AssertUnwindSafe(make)) else {",
    "panic!(\"nothing was refused\");",
    "};",
    "refusal",
    ".downcast_ref::<String>()",
    ".cloned()",
    ".or_else(|| refusal.downcast_ref::<&str>().map(ToString::to_string))",
    ".expect(\"a refusal has a message\")",
    "}",
];

const COUNT_TABLE_LINES: [&str; 9] = [
    "/// Reads the step's table of numbers, row by row; \".\" is 0.",
    "pub fn parse_count_table(step: &Step) -> Vec<Vec<usize>> {",
    "let table = step.table.as_ref().expect(\"the step has a table\");",
    "let read = |text: &String| match text.as_str() {",
    "\".\" => 0,",
    "digits => digits.parse().expect(\"a number or a dot\"),",
    "};",
    "table.rows.iter().map(|row| row.iter().map(read).collect()).collect()",
    "}",
];

const COUNT_ROWS_LINES: [&str; 11] = [
    "/// Reads rows of numbers: \"/\" stands between rows, \",\" between the numbers of one and \
     \".\" is 0.",
    "pub fn parse_count_rows(text: &str) -> Vec<Vec<usize>> {",
    "if text.is_empty() {",
    "return Vec::new();",
    "}",
    "let read = |cell: &str| match cell {",
    "\".\" => 0,",
    "digits => digits.parse().expect(\"a number or a dot\"),",
    "};",
    "text.split('/').map(|row| row.split(',').map(read).collect()).collect()",
    "}",
];

/// The letters that fit in a line of rustfmt.toml's 100 behind an arm's two indents.
const MOST_ARM_LETTERS: usize = 92;

fn variant(word: &HywayField) -> String {
    let own = word.keys.get(LANGUAGE).cloned();
    own.unwrap_or_else(|| pascal_case(&word.name))
}

/// What matches one of `item`'s words: an event is matched whatever it carries.
fn matched(item: &HywayItem, word: &HywayField) -> String {
    let variant = variant(word);
    if item.kind == EVENTS && !word.fields.is_empty() {
        format!("{variant} {{ .. }}")
    } else {
        variant
    }
}

/// Writes what a game's Rust parsing module may hold: a reader of the options table, a reader and a
/// writer for each choice, a writer for the events, and a reader and a writer for each type a step
/// says how to write.
pub struct Parsing<'e, 'g> {
    pub steps: &'e GameSteps<'g>,
    pub expressions: &'e ExpressionWriter<'e, 'g>,
}

impl<'e> Parsing<'e, '_> {
    pub fn entries(&'e self) -> Vec<ParsingEntry<'e>> {
        let items = || self.steps.game.items.iter();
        let mut entries = vec![ParsingEntry::new(OPTIONS_READER.to_owned(), || {
            self.options()
        })];
        for choice in items().filter(|item| item.kind == CHOICE) {
            entries.extend(self.choice(choice));
        }
        for events in items().filter(|item| item.kind == EVENTS) {
            entries.push(self.named(events));
        }
        for (base, pattern) in &self.steps.patterns {
            entries.push(ParsingEntry::new(reader(base), || {
                self.pattern_reader(base, pattern)
            }));
            let writer = writer(base, FormKind::Pattern);
            entries.push(ParsingEntry::new(writer, || {
                self.pattern_writer(base, pattern)
            }));
        }
        let table = table_reader(COUNT);
        entries.push(ParsingEntry::fixed(table, &COUNT_TABLE_LINES));
        let rows = ROWS_READER.to_owned();
        entries.push(ParsingEntry::fixed(rows, &COUNT_ROWS_LINES));
        entries.extend(
            [NUMBER, INTEGER, COUNT]
                .map(|base| self.number(base))
                .into_iter()
                .flatten(),
        );
        for shape in items().filter(|item| is_named_shape(item)) {
            entries.push(ParsingEntry::new(table_reader(&shape.phrase), || {
                let type_name = self.expressions.type_name(&shape.phrase);
                shape_table(self.steps, shape, &type_name)
            }));
        }
        entries.push(ParsingEntry::fixed(REFUSAL.to_owned(), &REFUSAL_LINES));
        entries
    }

    /// The reader and the writer of a number, whatever spaces a scenario leaves around it.
    fn number(&'e self, base: &'static str) -> [ParsingEntry<'e>; 2] {
        let type_name = || self.expressions.type_name(base);
        let article = || with_article(base);
        let (reader, writer) = (reader(base), writer(base, FormKind::Number));
        [
            ParsingEntry::new(reader.clone(), move || {
                let article = article();
                Ok(vec![
                    format!("/// Reads {article}."),
                    format!("pub fn {reader}(text: &str) -> {} {{", type_name()),
                    format!("text.trim().parse().expect(\"{article}\")"),
                    "}".to_owned(),
                ])
            }),
            ParsingEntry::new(writer.clone(), move || {
                Ok(vec![
                    format!("/// Writes {}.", article()),
                    format!("pub fn {writer}({base}: {}) -> String {{", type_name()),
                    format!("{base}.to_string()"),
                    "}".to_owned(),
                ])
            }),
        ]
    }

    fn options(&self) -> Written<Vec<String>> {
        let options = &self.steps.game.options;
        let type_name = self.expressions.type_name(&options.phrase);
        let mut lines = vec![
            "/// Reads a two-column table of option names and values; the rest keep their defaults."
                .to_owned(),
            format!("pub fn {OPTIONS_READER}(step: &Step) -> {type_name} {{"),
            format!("let mut options = {type_name}::default();"),
            "for row in &step.table.as_ref().expect(\"the step has a table\").rows {".to_owned(),
            "read_option(&mut options, &row[0], &row[1]);".to_owned(),
            "}".to_owned(),
            "options".to_owned(),
            "}".to_owned(),
            String::new(),
            format!("fn read_option(options: &mut {type_name}, name: &str, value: &str) {{"),
            "match name {".to_owned(),
        ];
        for field in &options.fields {
            lines.push(self.option_arm(field)?);
        }
        lines.extend(
            ["other => panic!(\"unknown option {other:?}\"),", "}", "}"].map(str::to_owned),
        );
        Ok(lines)
    }

    fn option_arm(&self, field: &HywayField) -> Written {
        let name = &field.name;
        let read = option_read(self.steps, field)?;
        let set = format!("options.{} = {read}", snake_name(name));
        let arm = format!("\"{name}\" => {set},");
        // An arm too long for its line becomes a block, whose statement Clippy wants ended.
        Ok(if arm.len() <= MOST_ARM_LETTERS {
            arm
        } else {
            format!("\"{name}\" => {{ {set}; }}")
        })
    }

    fn choice(&'e self, item: &'e HywayItem) -> [ParsingEntry<'e>; 3] {
        let phrase = &item.phrase;
        [
            ParsingEntry::new(reader(phrase), || Ok(self.choice_reader(item))),
            self.named(item),
            ParsingEntry::new(table_reader(phrase), || Ok(self.choice_table(item))),
        ]
    }

    fn choice_reader(&self, item: &HywayItem) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let mut lines = vec![
            format!(
                "/// Reads {} as a scenario writes it.",
                with_article(phrase)
            ),
            format!("pub fn {}(text: &str) -> {type_name} {{", reader(phrase)),
            "match text {".to_owned(),
        ];
        lines.extend(item.fields.iter().map(|word| {
            let (written, variant) = (written_word(word), variant(word));
            format!("\"{written}\" => {type_name}::{variant},")
        }));
        lines.extend([
            format!("other => panic!(\"unknown {phrase} {{other:?}}\"),"),
            "}".to_owned(),
            "}".to_owned(),
        ]);
        lines
    }

    fn choice_table(&self, item: &HywayItem) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let (table, reader) = (table_reader(phrase), reader(phrase));
        vec![
            format!("/// Reads the step's table, row by row, as a scenario writes each {phrase}."),
            format!("pub fn {table}(step: &Step) -> Vec<Vec<{type_name}>> {{"),
            "let table = step.table.as_ref().expect(\"the step has a table\");".to_owned(),
            format!(
                "table.rows.iter().map(|row| row.iter().map(|text| {reader}(text)).collect())\
                 .collect()"
            ),
            "}".to_owned(),
        ]
    }

    /// The writer of a choice's words, or of an event's kind.
    fn named(&'e self, item: &'e HywayItem) -> ParsingEntry<'e> {
        let writer = writer(&item.phrase, FormKind::Choice);
        ParsingEntry::new(writer, || Ok(self.name_writer(item)))
    }

    fn name_writer(&self, item: &HywayItem) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let value = snake_name(phrase);
        let writer = writer(phrase, FormKind::Choice);
        let is_copied = self.expressions.ownership.is_copied(phrase);
        let borrow = if is_copied { "" } else { "&" };
        let mut lines = vec![
            format!(
                "/// Writes {} as a scenario writes it.",
                with_article(phrase)
            ),
            format!("pub fn {writer}({value}: {borrow}{type_name}) -> &'static str {{"),
            format!("match {value} {{"),
        ];
        lines.extend(item.fields.iter().map(|word| {
            let (written, matched) = (written_word(word), matched(item, word));
            format!("{type_name}::{matched} => \"{written}\",")
        }));
        lines.extend(["}", "}"].map(str::to_owned));
        lines
    }

    fn pattern_reader(&self, base: &str, pattern: &str) -> Written<Vec<String>> {
        let type_name = self.expressions.type_name(base);
        let parts = pattern_parts(pattern)?;
        let mut lines = vec![
            format!("/// Reads {} written as \"{pattern}\".", with_article(base)),
            format!("pub fn {}(text: &str) -> {type_name} {{", reader(base)),
            format!("let mut parts = text.split({});", splitter(parts.separator)),
            format!("{type_name} {{"),
        ];
        lines.extend(parts.names.iter().map(|name| {
            let field = snake_name(name);
            format!("{field}: parts.next().expect(\"{field}\").parse().expect(\"{field}\"),")
        }));
        lines.extend(["}", "}"].map(str::to_owned));
        Ok(lines)
    }

    fn pattern_writer(&self, base: &str, pattern: &str) -> Written<Vec<String>> {
        let type_name = self.expressions.type_name(base);
        let parts = pattern_parts(pattern)?;
        let value = snake_name(base);
        let writer = writer(base, FormKind::Pattern);
        let blanks = vec!["{}"; parts.names.len()].join(parts.separator);
        let fields = parts.names.iter();
        let fields = fields.map(|name| format!("{value}.{}", snake_name(name)));
        let fields = fields.collect::<Vec<_>>().join(", ");
        Ok(vec![
            format!("/// Writes {} as \"{pattern}\".", with_article(base)),
            format!("pub fn {writer}({value}: {type_name}) -> String {{"),
            format!("format!(\"{blanks}\", {fields})"),
            "}".to_owned(),
        ])
    }
}

use super::parsing_names::{reader, table_reader, writer, OPTIONS_READER, ROWS_READER};
use super::{constant_name, defaults_name, option_read, shape_table};
use crate::hyway::type_names::COUNT;
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS};
use crate::hyway::writing::steps::{
    is_named_shape, pattern_parts, with_article, written_word, FormKind, GameSteps, ParsingEntry,
};
use crate::hyway::writing::typescript::ExpressionWriter;
use crate::hyway::writing::Written;
use crate::hyway::HywayItem;
use crate::patterns::naming_conventions::camel_case;

const COUNT_TABLE_LINES: [&str; 4] = [
    "/** Reads the step's table of numbers, row by row; \".\" is 0. */",
    "export function parseCountTable(table: DataTable): number[][] {",
    "return table.raw().map((row) => row.map((text) => (text === \".\" ? 0 : Number(text))));",
    "}",
];

const COUNT_ROWS_LINES: [&str; 6] = [
    "/** Reads rows of numbers: \"/\" stands between rows, \",\" between the numbers of one and \
     \".\" is 0. */",
    "export function parseCountRows(text: string): number[][] {",
    "if (text === \"\") return [];",
    "const read = (cell: string): number => (cell === \".\" ? 0 : Number(cell));",
    "return text.split(\"/\").map((row) => row.split(\",\").map(read));",
    "}",
];

/// `name` as the key of an object, in quotes when TypeScript needs them.
fn key(name: &str) -> String {
    let is_letter = |c: char| c.is_ascii_alphabetic() || c == '_' || c == '$';
    let is_plain =
        name.starts_with(is_letter) && name.chars().all(|c| is_letter(c) || c.is_ascii_digit());
    if is_plain {
        name.to_owned()
    } else {
        format!("\"{name}\"")
    }
}

/// Writes what a game's TypeScript parsing module may hold: a reader of the options table, a reader
/// and a writer for each choice, a writer for the events, and a reader and a writer for each type a
/// step says how to write.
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
            entries.push(self.named(events, ".type"));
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
        for shape in items().filter(|item| is_named_shape(item)) {
            entries.push(ParsingEntry::new(table_reader(&shape.phrase), || {
                let type_name = self.expressions.type_name(&shape.phrase);
                shape_table(self.steps, shape, &type_name)
            }));
        }
        entries
    }

    fn options(&self) -> Written<Vec<String>> {
        let options = &self.steps.game.options;
        let type_name = self.expressions.type_name(&options.phrase);
        let mut lines = vec![format!(
            "const OPTION_READERS: Partial<Record<string, (value: string) => \
             Partial<{type_name}>>> = {{"
        )];
        for field in &options.fields {
            let read = option_read(self.steps, field)?;
            let (name, field) = (key(&field.name), camel_case(&field.name));
            lines.push(format!("{name}: (value) => ({{ {field}: {read} }}),"));
        }
        lines.extend([
            "};".to_owned(),
            String::new(),
            "/** Reads a two-column table of option names and values; the rest keep their defaults. */"
                .to_owned(),
            format!("export function {OPTIONS_READER}(table: DataTable): {type_name} {{"),
            format!("return table.raw().reduce<{type_name}>((options, row) => {{"),
            "const [name, value] = getRequiredItems(row, 0, 2);".to_owned(),
            "const read = OPTION_READERS[name];".to_owned(),
            "if (read === undefined) throw new Error(`unknown option \"${name}\"`);".to_owned(),
            "return { ...options, ...read(value) };".to_owned(),
            format!("}}, {});", defaults_name(&options.phrase)),
            "}".to_owned(),
        ]);
        Ok(lines)
    }

    fn choice(&'e self, item: &'e HywayItem) -> [ParsingEntry<'e>; 3] {
        let phrase = &item.phrase;
        [
            ParsingEntry::new(reader(phrase), || Ok(self.choice_reader(item))),
            self.named(item, ""),
            ParsingEntry::new(table_reader(phrase), || Ok(self.choice_table(item))),
        ]
    }

    fn choice_reader(&self, item: &HywayItem) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let words = format!("{}_WORDS", constant_name(phrase));
        let read = item.fields.iter().map(|word| {
            let name = camel_case(&word.name);
            format!("{}: \"{name}\"", key(written_word(word)))
        });
        let read = read.collect::<Vec<_>>().join(", ");
        vec![
            format!("const {words}: Partial<Record<string, {type_name}>> = {{ {read} }};"),
            String::new(),
            format!(
                "/** Reads {} as a scenario writes it. */",
                with_article(phrase)
            ),
            format!(
                "export function {}(text: string): {type_name} {{",
                reader(phrase)
            ),
            format!("const word = {words}[text];"),
            format!("if (word === undefined) throw new Error(`unknown {phrase} \"${{text}}\"`);"),
            "return word;".to_owned(),
            "}".to_owned(),
        ]
    }

    fn choice_table(&self, item: &HywayItem) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let (table, reader) = (table_reader(phrase), reader(phrase));
        vec![
            format!(
                "/** Reads the step's table, row by row, as a scenario writes each {phrase}. */"
            ),
            format!("export function {table}(table: DataTable): {type_name}[][] {{"),
            format!("return table.raw().map((row) => row.map({reader}));"),
            "}".to_owned(),
        ]
    }

    /// The writer of a choice's words; of an event's kind when `member` is its `.type`.
    fn named(&'e self, item: &'e HywayItem, member: &'static str) -> ParsingEntry<'e> {
        let writer = writer(&item.phrase, FormKind::Choice);
        ParsingEntry::new(writer, move || Ok(self.name_writer(item, member)))
    }

    fn name_writer(&self, item: &HywayItem, member: &str) -> Vec<String> {
        let phrase = &item.phrase;
        let type_name = self.expressions.type_name(phrase);
        let names = format!("{}_NAMES", constant_name(phrase));
        let value = camel_case(phrase);
        let keys = if member.is_empty() {
            type_name.clone()
        } else {
            format!("{type_name}[\"type\"]")
        };
        let words = item.fields.iter();
        let pairs = words.map(|word| {
            let name = camel_case(&word.name);
            format!("{name}: \"{}\"", written_word(word))
        });
        let pairs = pairs.collect::<Vec<_>>().join(", ");
        vec![
            format!("const {names}: Record<{keys}, string> = {{ {pairs} }};"),
            String::new(),
            format!(
                "/** Writes {} as a scenario writes it. */",
                with_article(phrase)
            ),
            format!(
                "export function {}({value}: {type_name}): string {{",
                writer(phrase, FormKind::Choice)
            ),
            format!("return {names}[{value}{member}];"),
            "}".to_owned(),
        ]
    }

    fn pattern_reader(&self, base: &str, pattern: &str) -> Written<Vec<String>> {
        let type_name = self.expressions.type_name(base);
        let parts = pattern_parts(pattern)?;
        let fields: Vec<_> = parts.names.iter().map(|name| camel_case(name)).collect();
        let (fields, count) = (fields.join(", "), fields.len());
        let separator = parts.separator;
        Ok(vec![
            format!(
                "/** Reads {} written as \"{pattern}\". */",
                with_article(base)
            ),
            format!(
                "export function {}(text: string): {type_name} {{",
                reader(base)
            ),
            format!(
                "const [{fields}] = getRequiredItems(text.split(\"{separator}\").map(Number), 0, \
                 {count});"
            ),
            format!("return {{ {fields} }};"),
            "}".to_owned(),
        ])
    }

    fn pattern_writer(&self, base: &str, pattern: &str) -> Written<Vec<String>> {
        let type_name = self.expressions.type_name(base);
        let parts = pattern_parts(pattern)?;
        let value = camel_case(base);
        let fields = parts.names.iter();
        let fields = fields.map(|name| format!("${{{value}.{}}}", camel_case(name)));
        let written = fields.collect::<Vec<_>>().join(parts.separator);
        Ok(vec![
            format!("/** Writes {} as \"{pattern}\". */", with_article(base)),
            format!(
                "export function {}({value}: {type_name}): string {{",
                writer(base, FormKind::Pattern)
            ),
            format!("return `{written}`;"),
            "}".to_owned(),
        ])
    }
}

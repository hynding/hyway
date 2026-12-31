use std::collections::BTreeMap;

use crate::hyway::replaced_matches;

const TEXT_MARKS: [&str; 2] = ["\"\"\"", "```"];
const SCENARIO_WORDS: [&str; 4] = ["Scenario", "Example", "Background", "Rule"];
const EXAMPLES_WORDS: [&str; 2] = ["Examples:", "Scenarios:"];
const FIRST_WORDS: [&str; 3] = ["Given", "When", "Then"];
const NEXT_WORDS: [&str; 3] = ["And", "But", "*"];

/// A step as a scenario has it.
#[derive(Debug)]
pub struct ScenarioStep {
    /// The word it starts with: that of the step before it for `And`, `But` and `*`.
    pub word: String,
    /// What follows that word, once for each row of the scenario's examples.
    pub sentences: Vec<String>,
}

/// A scenario as far as it is read.
#[derive(Default)]
struct Scenario<'t> {
    /// Each step's word and what follows it, with its blanks.
    steps: Vec<(&'t str, &'t str)>,
    /// The rows of each table of its examples, the names first.
    examples: Vec<Vec<Vec<String>>>,
}

/// The cells of a row of a scenario's table, as Gherkin reads them: `\|`, `\\` and `\n` are escapes.
fn example_cells(row: &str) -> Vec<String> {
    let mut cells = Vec::new();
    let mut cell = String::new();
    let mut characters = row.trim_start_matches('|').chars();
    while let Some(character) = characters.next() {
        match character {
            '|' => cells.push(std::mem::take(&mut cell)),
            '\\' => match characters.next() {
                Some('n') => cell.push('\n'),
                Some(escaped @ ('|' | '\\')) => cell.push(escaped),
                other => cell.extend(std::iter::once('\\').chain(other)),
            },
            _ => cell.push(character),
        }
    }
    cells.iter().map(|cell| cell.trim().to_owned()).collect()
}

fn is_mark(line: &str) -> bool {
    TEXT_MARKS.iter().any(|mark| line.starts_with(mark))
}

/// Whether the line starts a scenario, or what else has steps or scenarios of its own.
fn is_scenario_start(line: &str) -> bool {
    let mut rests = SCENARIO_WORDS
        .iter()
        .filter_map(|word| line.strip_prefix(word));
    rests.any(|rest| rest.contains(':') && !rest.starts_with(char::is_alphanumeric))
}

impl<'t> Scenario<'t> {
    /// Reads a line outside any text.
    fn read(&mut self, line: &'t str) {
        if EXAMPLES_WORDS.iter().any(|word| line.starts_with(word)) {
            self.examples.push(Vec::new());
        } else if line.starts_with('|') {
            // A table before any examples is a step's.
            if let Some(rows) = self.examples.last_mut() {
                rows.push(example_cells(line));
            }
        } else if let Some((said, sentence)) = line.split_once(' ') {
            let before = self.steps.last().map_or("Given", |(word, _)| *word);
            if FIRST_WORDS.contains(&said) {
                self.steps.push((said, sentence.trim_start()));
            } else if NEXT_WORDS.contains(&said) {
                self.steps.push((before, sentence.trim_start()));
            }
        }
    }

    /// The values of each row of the examples by their names; one with none for a scenario without.
    fn rows(&self) -> Vec<BTreeMap<&str, &str>> {
        if self.examples.is_empty() {
            return vec![BTreeMap::new()];
        }
        let tables = self.examples.iter().filter_map(|table| table.split_first());
        let rows = tables.flat_map(|(names, rows)| rows.iter().map(move |cells| (names, cells)));
        rows.map(|(names, cells)| {
            let pairs = names.iter().zip(cells);
            pairs
                .map(|(name, cell)| (name.as_str(), cell.as_str()))
                .collect()
        })
        .collect()
    }

    fn filled_steps(&self) -> Vec<ScenarioStep> {
        let rows = self.rows();
        let steps = self.steps.iter();
        steps
            .map(|(word, sentence)| ScenarioStep {
                word: (*word).to_owned(),
                sentences: rows.iter().map(|row| filled(sentence, row)).collect(),
            })
            .collect()
    }
}

/// A step with the values of a row in its blanks (`<glow>`); any other blank stays.
fn filled(sentence: &str, row: &BTreeMap<&str, &str>) -> String {
    replaced_matches(sentence, |_, rest| {
        let (name, _) = rest.strip_prefix('<')?.split_once('>')?;
        let value = row.get(name)?;
        Some((name.len() + "<>".len(), (*value).to_owned()))
    })
}

/// The steps of a block of scenarios, in order.
pub fn scenario_steps(text: &str) -> Vec<ScenarioStep> {
    let mut scenario = Scenario::default();
    let mut steps = Vec::new();
    let mut is_in_text = false;
    for line in text.split('\n').map(str::trim) {
        if is_mark(line) {
            is_in_text = !is_in_text;
        } else if !is_in_text && is_scenario_start(line) {
            steps.extend(std::mem::take(&mut scenario).filled_steps());
        } else if !is_in_text {
            scenario.read(line);
        }
    }
    steps.extend(scenario.filled_steps());
    steps
}

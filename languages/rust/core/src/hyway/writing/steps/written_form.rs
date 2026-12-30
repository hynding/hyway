use super::GameSteps;
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS};
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayField, HywayStep, HywayStepLine, HywayStepLineKind as Line};

/// How one value is written: as a choice word (an event's is its kind), in a pattern (`x,y`), as a
/// number or as a row of counts.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FormKind {
    Choice,
    Pattern,
    Number,
    Rows,
}

/// How a scenario writes a value of a type as text.
#[derive(Debug, Clone)]
pub struct WrittenForm {
    /// The type of one value.
    pub base: String,
    /// Whether the text is a list of them.
    pub is_list: bool,
    /// Whether it may be nothing.
    pub is_optional: bool,
    pub kind: FormKind,
    /// What stands between the values of a list.
    pub separator: &'static str,
}

/// The type and the pattern of each `where ... written "<pattern>"` line, in the blocks too.
fn patterns(line: &HywayStepLine) -> Vec<(&str, &str)> {
    match &line.kind {
        Line::Each { lines, .. } => lines.iter().flat_map(patterns).collect(),
        Line::Written {
            type_name, pattern, ..
        } if !pattern.is_empty() => vec![(type_names::item(type_name), pattern)],
        _ => Vec::new(),
    }
}

/// How the steps say one value of a type is written in a scenario, by type: the last pattern given
/// for it, at the place of its first.
pub fn written_patterns(steps: &[HywayStep]) -> Vec<(String, String)> {
    let mut written: Vec<(String, String)> = Vec::new();
    let lines = steps.iter().flat_map(|step| &step.lines);
    for (type_name, pattern) in lines.flat_map(patterns) {
        if let Some(known) = written.iter_mut().find(|(other, _)| other == type_name) {
            pattern.clone_into(&mut known.1);
        } else {
            written.push((type_name.to_owned(), pattern.to_owned()));
        }
    }
    written
}

/// How a scenario writes a choice word: as its `written` key says (`"@"`), else as its name.
pub fn written_word(word: &HywayField) -> &str {
    word.keys.get("written").unwrap_or(&word.name)
}

impl GameSteps<'_> {
    /// How a scenario writes a value of the type as text. Choice words and numbers of a list are
    /// parted by a comma, rows of counts by a slash, values that follow a pattern by a space. Fails
    /// for a type that is no choice, no number and not given a pattern by a `where ... written` line.
    pub fn form(&self, type_name: &str) -> Written<WrittenForm> {
        let present = type_names::present(type_name);
        let base = type_names::item(present);
        let item = self.game.items.get(base);
        let is_worded = item.is_some_and(|item| [CHOICE, EVENTS].contains(&item.kind.as_str()));
        let (kind, separator) = if self.patterns.iter().any(|(other, _)| other == base) {
            (FormKind::Pattern, " ")
        } else if type_names::is_list(base) && type_names::item(base) == type_names::COUNT {
            (FormKind::Rows, "/")
        } else if type_names::is_number(base) {
            (FormKind::Number, ",")
        } else if is_worded {
            (FormKind::Choice, ",")
        } else {
            return Err(refusal(format!(
                "hyway cannot write \"{type_name}\" as a scenario writes it yet"
            )));
        };
        Ok(WrittenForm {
            base: base.to_owned(),
            is_list: type_names::is_list(present),
            is_optional: type_names::is_optional(type_name),
            kind,
            separator,
        })
    }
}

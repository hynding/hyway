use std::collections::BTreeMap;

use super::expression_writer::field_entry;
use super::{panics_section, snake_name, ExpressionWriter, INDENT, LANGUAGE, NEW_STATE, SELF};
use crate::hyway::writing::change::change;
use crate::hyway::writing::creation::{creation, Creation, Start};
use crate::hyway::writing::expressions::names_read_in;
use crate::hyway::writing::item_kinds::{is_predicate, is_stateful, EVENTS};
use crate::hyway::writing::narrowed_name::{narrow_name, narrowed_name};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::sentences::{all_sentences, is_changing, is_eventful, is_leaving_block};
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{
    type_names, HywayBranch, HywayGuardWord, HywayItem, HywaySentence, HywaySentenceKind as Kind,
};

/// An item is a method, so it sits one level inside its `impl` and its body two.
const BODY_DEPTH: usize = 2;
const OPTIONS: &str = "options";

/// Writes an item as a Rust method. A transition changes `self` in the order written and returns
/// what the item provides, or the events it reports when it reports any; a function or predicate
/// borrows `self` and returns its value.
pub(super) struct ItemWriter<'s, 'g> {
    pub(super) scope: &'s Scope<'g>,
    pub(super) is_eventful: bool,
    /// How the item starts a new state, when it does: it is then a function, not a method.
    creation: Option<Creation<'g>>,
    pub(super) expressions: ExpressionWriter<'s, 'g>,
}

/// The code of the game's item called `phrase`, as it stands inside its `impl`.
pub fn item_code(game: &Game, phrase: &str) -> Written {
    let scope = Scope::of_item(game, phrase)?;
    ItemWriter::new(&scope)?.item()
}

/// The indentation of a line `depth` blocks deep.
pub(super) fn indentation(depth: usize) -> String {
    INDENT.repeat(depth)
}

/// The indent of a statement that leaves the method, and the value it leaves with; `None` for any
/// other line.
fn returned(line: &str) -> Option<(&str, &str)> {
    let statement = line.trim_start();
    let indent = &line[..line.len() - statement.len()];
    let value = statement.strip_prefix("return")?.strip_suffix(';')?;
    let value = match value.strip_prefix(' ') {
        Some(value) => value,
        None if value.is_empty() => value,
        None => return None,
    };
    (!value.contains('\n')).then_some((indent, value))
}

/// The lines with a last `return value;` as the bare value, and a last bare `return;` dropped.
fn ended_lines(mut lines: Vec<String>) -> Vec<String> {
    let Some(last) = lines.pop() else {
        return lines;
    };
    match returned(&last) {
        Some((indent, value)) if indent.len() == INDENT.len() * BODY_DEPTH => {
            if !value.is_empty() {
                lines.push(format!("{indent}{value}"));
            }
        }
        _ => lines.push(last),
    }
    lines
}

impl<'s, 'g> ItemWriter<'s, 'g> {
    fn new(scope: &'s Scope<'g>) -> Written<Self> {
        let creation = creation(scope)?;
        let expressions = if creation.is_none() {
            ExpressionWriter::new(scope, SELF, &format!("{SELF}.{OPTIONS}"))
        } else {
            ExpressionWriter::new(scope, NEW_STATE, OPTIONS)
        };
        Ok(Self {
            scope,
            is_eventful: is_eventful(&scope.game.items, &scope.item.phrase),
            creation,
            expressions,
        })
    }

    fn item(&self) -> Written {
        let item = self.scope.item;
        let native = item.native.get(LANGUAGE);
        let lines = native.map_or_else(|| self.item_lines(), |lines| Ok(lines.clone()))?;
        let mut written: Vec<String> = item
            .description
            .iter()
            .map(|l| format!("/// {l}"))
            .collect();
        // Code written by hand says for itself when it panics.
        if native.is_none() {
            written.extend(panics_section(&lines, &item.description));
        }
        written.extend(lines);
        for line in written.iter_mut().filter(|line| !line.is_empty()) {
            line.insert_str(0, INDENT);
        }
        Ok(written.join("\n"))
    }

    /// The method from its signature to its closing brace.
    fn item_lines(&self) -> Written<Vec<String>> {
        let Scope { item, game, .. } = self.scope;
        let is_starting = self.creation.is_some();
        let is_method = !is_starting && !is_stateless(game, item);
        let receiver = if self.is_transition() {
            "&mut self"
        } else {
            "&self"
        };
        let receiver = is_method.then(|| receiver.to_owned());
        let inputs = item.inputs.iter().map(|input| {
            let type_name = self.expressions.input_type(item, input);
            format!("{}: {type_name}", snake_name(&input.name))
        });
        let parameters: Vec<_> = receiver.into_iter().chain(inputs).collect();
        let provided = match self.provided_type()? {
            provided if provided.is_empty() => provided,
            provided => format!(" -> {provided}"),
        };
        let mut lines = Vec::new();
        // A public method that only hands back a value is of no use to a caller who drops it.
        if (!self.is_transition() || is_starting) && !item.is_private {
            lines.push("#[must_use]".to_owned());
        }
        lines.push(format!(
            "{}fn {}({}){provided} {{",
            if item.is_private { "" } else { "pub " },
            self.expressions.item_name(item),
            parameters.join(", ")
        ));
        let body = self.body_lines()?;
        lines.extend(body.iter().map(|line| line[INDENT.len()..].to_owned()));
        lines.push("}".to_owned());
        Ok(lines)
    }

    pub(super) fn is_transition(&self) -> bool {
        is_stateful(self.scope.item)
    }

    fn provided_type(&self) -> Written {
        let item = self.scope.item;
        let events = if self.is_eventful {
            let events = type_names::list(&self.events()?.phrase);
            self.expressions.type_name(&events)
        } else {
            String::new()
        };
        if self.creation.is_some() {
            return Ok(if self.is_eventful {
                format!("(Self, {events})")
            } else {
                "Self".to_owned()
            });
        }
        if self.is_eventful {
            return Ok(events);
        }
        if is_predicate(item) {
            return Ok(self.expressions.type_name(type_names::YES_OR_NO));
        }
        Ok(match &item.provides {
            None => String::new(),
            Some(provides) => {
                let own = item.provided_as.get(LANGUAGE).cloned();
                own.unwrap_or_else(|| self.expressions.type_name(provides))
            }
        })
    }

    /// The item that lists the events the game reports.
    pub(super) fn events(&self) -> Written<&'g HywayItem> {
        let mut items = self.scope.game.items.iter();
        let events = items.find(|item| item.kind == EVENTS);
        found(events, || "the events the game reports".to_owned())
    }

    /// What the item hands back where it ends or stops; "" when that is nothing.
    pub(super) fn result(&self) -> String {
        match (self.creation.is_some(), self.is_eventful) {
            (true, true) => format!("({NEW_STATE}, events)"),
            (true, false) => NEW_STATE.to_owned(),
            (false, true) => "events".to_owned(),
            (false, false) => String::new(),
        }
    }

    /// The body, ending in the value it returns where the last statement would return it.
    fn body_lines(&self) -> Written<Vec<String>> {
        let indent = indentation(BODY_DEPTH);
        let sentences = &self.scope.item.sentences;
        let mut lines = Vec::new();
        if self.is_eventful {
            lines.push(format!("{indent}let mut events = Vec::new();"));
        }
        if let Some(creation) = &self.creation {
            lines.extend(self.creation_lines(creation)?);
        } else {
            lines.extend(self.block_lines(sentences, BODY_DEPTH)?);
            let result = self.result();
            if !result.is_empty() && !is_leaving_block(sentences) {
                lines.push(format!("{indent}return {result};"));
            }
        }
        Ok(ended_lines(lines))
    }

    /// A new state: the names worked out first, the state with every field, then the rest.
    fn creation_lines(&self, creation: &Creation) -> Written<Vec<String>> {
        let indent = indentation(BODY_DEPTH);
        let ownership = &self.expressions.ownership;
        let rest_names = names_read_in(creation.rest);
        let mut names = rest_names.clone();
        if let Start::Built(sets) = &creation.start {
            names.extend(names_read_in(sets.values().copied()));
        }
        let mut lines =
            ownership.with_read_after(&names, || self.lines_of(&creation.opening, BODY_DEPTH))?;
        let built = ownership.with_read_after(&rest_names, || self.start_value(&creation.start))?;
        if creation.rest.is_empty() && !self.is_eventful {
            lines.push(format!("{indent}return {built};"));
            return Ok(lines);
        }
        let is_changed = all_sentences(creation.rest).into_iter().any(is_changing);
        let keyword = if is_changed { "let mut" } else { "let" };
        lines.push(format!("{indent}{keyword} {NEW_STATE} = {built};"));
        lines.extend(self.block_lines(creation.rest, BODY_DEPTH)?);
        lines.push(format!("{indent}return {};", self.result()));
        Ok(lines)
    }

    /// A new state as code: what another creation gives, or every field put together.
    fn start_value(&self, start: &Start) -> Written {
        match start {
            Start::Done(start) => self.started(start),
            Start::Built(sets) => self.built(sets),
        }
    }

    /// Every field of a new state put together, each as its `set` says or as the input of its name.
    fn built(&self, sets: &BTreeMap<&str, &HywaySentence>) -> Written {
        let ownership = &self.expressions.ownership;
        let fields = &self.scope.game.state.fields;
        // A field taken from an input may be moved, so what still reads that input comes before it.
        let (moved, mut ordered): (Vec<_>, Vec<_>) = fields.iter().partition(|field| {
            !sets.contains_key(field.name.as_str()) && !ownership.is_copied(&field.type_name)
        });
        ordered.extend(moved);
        let mut entries = Vec::with_capacity(ordered.len());
        for (index, field) in ordered.iter().enumerate() {
            let key = snake_name(&field.name);
            let Some(sentence) = sets.get(field.name.as_str()) else {
                entries.push(key);
                continue;
            };
            let later = ordered[index + 1..].iter();
            let later = later.filter_map(|field| sets.get(field.name.as_str()).copied());
            let value = ownership.with_read_after(&names_read_in(later), || {
                let change = change(self.scope, sentence)?;
                let change = change.ok_or_else(|| self.stray(sentence))?;
                self.expressions.first_value(&change)
            })?;
            entries.push(field_entry(key, &value));
        }
        Ok(format!("Self {{ {} }}", entries.join(", ")))
    }

    /// The state another creation gives.
    fn started(&self, start: &HywaySentence) -> Written {
        let Kind::Do { phrase, inputs } = &start.kind else {
            return Err(self.stray(start));
        };
        let items = &self.scope.game.items;
        if is_eventful(items, phrase) {
            return Err(refusal(format!(
                "hyway cannot start with \"{phrase}\" yet: it reports events"
            )));
        }
        let item = found(items.get(phrase), || format!("an item called \"{phrase}\""))?;
        let values = self.expressions.inputs(phrase, inputs, &[])?.join(", ");
        Ok(format!(
            "Self::{}({values})",
            self.expressions.item_name(item)
        ))
    }

    pub(super) fn block_lines(
        &self,
        sentences: &[HywaySentence],
        depth: usize,
    ) -> Written<Vec<String>> {
        let sentences: Vec<_> = sentences.iter().collect();
        self.lines_of(&sentences, depth)
    }

    /// The lines of sentences in order, each written knowing what the ones after it still read.
    fn lines_of(&self, sentences: &[&HywaySentence], depth: usize) -> Written<Vec<String>> {
        let mut lines = Vec::new();
        for (index, sentence) in sentences.iter().enumerate() {
            let names = names_read_in(sentences[index + 1..].iter().copied());
            let ownership = &self.expressions.ownership;
            lines.extend(
                ownership.with_read_after(&names, || self.sentence_lines(sentence, depth))?,
            );
            narrow_name(self.scope, sentence);
        }
        Ok(lines)
    }

    fn sentence_lines(&self, sentence: &HywaySentence, depth: usize) -> Written<Vec<String>> {
        let indent = indentation(depth);
        let narrowed = narrowed_name(self.scope, sentence);
        match &sentence.kind {
            Kind::When(branches) => return self.when_lines(branches, narrowed, depth),
            Kind::Each {
                name,
                list,
                sentences,
            } => return self.each_lines(name, (list, sentences), depth),
            // What a refusal with a guard asserts says when it refuses, so nothing stands around it.
            Kind::Refuse(message) if narrowed.is_none() => {
                let refused = self.refusal_statement(message, sentence.guard.as_ref())?;
                return Ok(vec![format!("{indent}{refused}")]);
            }
            _ => {}
        }
        let statements = self.statements(sentence)?;
        let Some(guard) = &sentence.guard else {
            return Ok(statements.iter().map(|s| format!("{indent}{s}")).collect());
        };
        let inner = statements.iter().map(|s| format!("{indent}{INDENT}{s}"));
        if let Some(narrowed) = narrowed {
            return self.present_lines(narrowed, inner.collect(), depth);
        }
        let condition = self.expressions.condition(&guard.condition, guard.word)?;
        let mut lines = vec![format!("{indent}if {condition} {{")];
        lines.extend(inner);
        lines.push(format!("{indent}}}"));
        Ok(lines)
    }

    /// The name holding what is there from here on, and what is done first when nothing is.
    fn present_lines(
        &self,
        narrowed: &str,
        inner: Vec<String>,
        depth: usize,
    ) -> Written<Vec<String>> {
        let indent = indentation(depth);
        let name = self.expressions.path(narrowed)?;
        // Nothing given for nothing is what `?` says, which Clippy asks for.
        if matches!(inner.as_slice(), [only] if only.trim() == "return None;") {
            return Ok(vec![format!("{indent}let {name} = {name}?;")]);
        }
        let mut lines = vec![format!("{indent}let Some({name}) = {name} else {{")];
        lines.extend(inner);
        lines.push(format!("{indent}}};"));
        Ok(lines)
    }

    /// A `when` block as an `if` chain. A block that leaves when a name is nothing is a
    /// `let ... else`, which leaves the name holding what is there.
    fn when_lines(
        &self,
        branches: &[HywayBranch],
        narrowed: Option<&str>,
        depth: usize,
    ) -> Written<Vec<String>> {
        if let (Some(narrowed), Some(only)) = (narrowed, branches.first()) {
            let inner = self.block_lines(&only.sentences, depth + 1)?;
            return self.present_lines(narrowed, inner, depth);
        }
        let indent = indentation(depth);
        let mut lines = Vec::new();
        for (index, branch) in branches.iter().enumerate() {
            let start = if index == 0 { "" } else { "} else " };
            let condition = match &branch.condition {
                Some(condition) => {
                    let held = self
                        .expressions
                        .condition(condition, HywayGuardWord::When)?;
                    format!("if {held} ")
                }
                None => String::new(),
            };
            lines.push(format!("{indent}{start}{condition}{{"));
            lines.extend(self.block_lines(&branch.sentences, depth + 1)?);
        }
        lines.push(format!("{indent}}}"));
        Ok(lines)
    }

    /// A refusal of a sentence that the item may not hold.
    pub(super) fn stray(&self, sentence: &HywaySentence) -> crate::hyway::HywayError {
        let (text, phrase) = (&sentence.text, &self.scope.item.phrase);
        refusal(format!("hyway cannot write \"{text}\" in \"{phrase}\""))
    }
}

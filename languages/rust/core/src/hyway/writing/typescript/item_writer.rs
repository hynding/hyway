use super::page::PagePlan;
use super::{block, change_entry, doc_lines, ExpressionWriter};
use super::{DEFAULT_RESULT, INDENT, RESULT, STATE};
use crate::hyway::writing::change::change;
use crate::hyway::writing::creation::{creation, Creation, Start};
use crate::hyway::writing::item_kinds::{
    is_board, is_stateful, is_written_kind, provided_type, EVENTS,
};
use crate::hyway::writing::narrowed_name::{narrow_name, present_names};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::sentences::{
    all_sentences, change_runs, is_changing, is_direct, is_eventful, is_leaving_block, Run,
};
use crate::hyway::writing::sifts::{sifted_lists, Sifted};
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{
    type_names, HywayBranch, HywayExpression, HywayGuard, HywayGuardWord, HywayItem, HywaySentence,
    HywaySentenceKind as Kind,
};
use crate::patterns::naming_conventions::camel_case;

const OPTIONS: &str = "options";

/// How a transition gives the next state.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Steps {
    /// Built once at its end, or not at all: the item is no transition.
    None,
    /// Only read, while the transition reports events.
    Reading,
    /// Kept in a variable that each change replaces, in the order written.
    Changing,
}

/// Writes an item as a TypeScript function. A function or predicate reads the state. A transition
/// gives the next state and never changes the one it takes: when its changes all come at its end
/// it returns the next state built once; otherwise it keeps the state in a variable that each
/// change replaces, in the order written. A transition that reports events returns them with the
/// state. A yes or no that a transition provides is not written: a caller reads it as whether the
/// state changed.
pub(super) struct ItemWriter<'s, 'g> {
    pub(super) scope: &'s Scope<'g>,
    is_eventful: bool,
    steps: Steps,
    /// How the item starts a new state, when it does: it then takes no state.
    creation: Option<Creation<'g>>,
    /// The variable the state is read through.
    pub(super) state_name: String,
    pub(super) expressions: ExpressionWriter<'s, 'g>,
    /// The page whose board is written, which says what a press of a picture does.
    pub(super) page: Option<&'s PagePlan<'g>>,
}

/// The code of the game's item called `phrase`.
pub fn item_code(game: &Game, phrase: &str) -> Written {
    scoped_item_code(&Scope::of_item(game, phrase)?)
}

/// The code of the scope's item.
pub fn scoped_item_code(scope: &Scope) -> Written {
    ItemWriter::new(scope)?.item()
}

/// The lines of the sentences of a page's board alone, for the function that opens and ends them.
pub fn board_lines<'g>(page: &PagePlan<'g>, scope: &Scope<'g>) -> Written<Vec<String>> {
    let mut writer = ItemWriter::new(scope)?;
    writer.page = Some(page);
    writer.block_lines(&scope.item.sentences, 1)
}

/// The indentation of a line `depth` blocks deep.
pub(super) fn indentation(depth: usize) -> String {
    INDENT.repeat(depth)
}

impl<'s, 'g> ItemWriter<'s, 'g> {
    fn new(scope: &'s Scope<'g>) -> Written<Self> {
        let (item, game) = (scope.item, scope.game);
        let creation = creation(scope)?;
        let is_stepped =
            is_stateful(item) && (creation.is_some() || !is_direct(&game.items, &item.sentences));
        let changed = creation
            .as_ref()
            .map_or(item.sentences.as_slice(), |creation| creation.rest);
        let steps = if !is_stepped {
            Steps::None
        } else if all_sentences(changed).into_iter().any(is_changing) {
            Steps::Changing
        } else {
            Steps::Reading
        };
        // The last word of a state's phrase (`game state`) is dropped to name it as it changes.
        let phrase = &game.state.phrase;
        let own_name = camel_case(phrase.strip_suffix(" state").unwrap_or(phrase));
        let is_renamed = steps == Steps::Changing || creation.is_some() || is_board(item);
        let state_name = if is_renamed {
            own_name
        } else {
            STATE.to_owned()
        };
        let options_path = if creation.is_some() {
            OPTIONS.to_owned()
        } else {
            format!("{state_name}.{OPTIONS}")
        };
        Ok(Self {
            expressions: ExpressionWriter::new(scope, &state_name, &options_path),
            is_eventful: is_eventful(&game.items, &item.phrase),
            scope,
            steps,
            creation,
            state_name,
            page: None,
        })
    }

    fn item(&self) -> Written {
        let item = self.scope.item;
        let mut lines = doc_lines(&item.description, "");
        if let Some(native) = item.native.get("typescript") {
            lines.extend(native.iter().cloned());
            return Ok(lines.join("\n"));
        }
        let export = if item.is_private { "" } else { "export " };
        let name = self.expressions.item_name(item);
        let parameters = self.parameters().join(", ");
        let provided = self.expressions.handed_type(&self.provided_type());
        lines.push(format!(
            "{export}function {name}({parameters}): {provided} {{"
        ));
        lines.extend(if self.steps == Steps::None {
            self.direct_lines()?
        } else {
            self.stepped_lines()?
        });
        lines.push("}".to_owned());
        Ok(lines.join("\n"))
    }

    fn parameters(&self) -> Vec<String> {
        let Scope { item, game, .. } = self.scope;
        let parameter = |name: &str, type_name: &str| {
            format!("{name}: {}", self.expressions.handed_type(type_name))
        };
        let is_taking = self.creation.is_none() && !is_stateless(game, item);
        let state = is_taking.then(|| parameter(STATE, &game.state.phrase));
        let inputs = item.inputs.iter();
        state
            .into_iter()
            .chain(inputs.map(|input| parameter(&camel_case(&input.name), &input.type_name)))
            .collect()
    }

    fn provided_type(&self) -> String {
        let Scope { item, game, .. } = self.scope;
        if self.is_eventful {
            let own = game.names.get(RESULT);
            own.map_or(DEFAULT_RESULT, String::as_str).to_owned()
        } else if is_stateful(item) {
            game.state.phrase.clone()
        } else {
            provided_type(item).to_owned()
        }
    }

    /// What a transition returns: the state, with the events when it reports any.
    pub(super) fn result(&self) -> String {
        let name = &self.state_name;
        if !self.is_eventful {
            name.clone()
        } else if name == STATE {
            format!("{{ {STATE}, events }}")
        } else {
            format!("{{ {STATE}: {name}, events }}")
        }
    }

    pub(super) fn is_stepped(&self) -> bool {
        self.steps != Steps::None
    }

    /// A function's sentences as they come; for a transition, each guard that leaves, then the
    /// state with every change applied.
    fn direct_lines(&self) -> Written<Vec<String>> {
        let sentences = &self.scope.item.sentences;
        if !is_stateful(self.scope.item) {
            return self.block_lines(sentences, 1);
        }
        let mut changes = Vec::new();
        let mut lines = Vec::new();
        for sentence in sentences {
            if let Some(entry) = self.entry(sentence)? {
                changes.push(entry);
            } else if let Some(guard) = &sentence.guard {
                let left = [format!("return {STATE};")];
                lines.extend(self.guarded_lines(guard, &left, 1)?);
            }
        }
        let next = if changes.is_empty() {
            STATE.to_owned()
        } else {
            format!("{{ ...{STATE}, {} }}", changes.join(", "))
        };
        lines.push(format!("{INDENT}return {next};"));
        Ok(lines)
    }

    fn stepped_lines(&self) -> Written<Vec<String>> {
        let sentences = &self.scope.item.sentences;
        let mut lines = Vec::new();
        if self.is_eventful {
            let events = self.expressions.type_name(&self.events()?.phrase);
            lines.push(format!("{INDENT}const events: {events}[] = [];"));
        }
        // A state another creation gives and nothing changes is returned as it is given.
        let mut is_left = is_leaving_block(sentences);
        if let Some(creation) = &self.creation {
            lines.extend(self.creation_lines(creation)?);
            let is_started = matches!(creation.start, Start::Done(_));
            is_left |= is_started && creation.rest.is_empty();
        } else {
            if self.steps == Steps::Changing {
                lines.push(format!("{INDENT}let {} = {STATE};", self.state_name));
            }
            lines.extend(self.block_lines(sentences, 1)?);
        }
        if !is_left {
            lines.push(format!("{INDENT}return {};", self.result()));
        }
        Ok(lines)
    }

    /// The word a new state is declared with.
    fn keyword(&self) -> &'static str {
        if self.steps == Steps::Changing {
            "let"
        } else {
            "const"
        }
    }

    /// A new state: the names worked out first, the state with every field, then the rest.
    fn creation_lines(&self, creation: &Creation) -> Written<Vec<String>> {
        let mut lines = Vec::new();
        for sentence in &creation.opening {
            lines.extend(self.single_lines(sentence, 1)?);
        }
        let sets = match &creation.start {
            Start::Done(start) => {
                let started = self.started(start)?;
                lines.push(if !creation.rest.is_empty() {
                    let (keyword, name) = (self.keyword(), &self.state_name);
                    format!("{INDENT}{keyword} {name} = {started};")
                } else if self.is_eventful {
                    format!("{INDENT}return {{ {STATE}: {started}, events }};")
                } else {
                    format!("{INDENT}return {started};")
                });
                lines.extend(self.block_lines(creation.rest, 1)?);
                return Ok(lines);
            }
            Start::Built(sets) => sets,
        };
        let state = &self.scope.game.state;
        let entries: Written<Vec<_>> = state
            .fields
            .iter()
            .map(|field| {
                let set = sets.get(field.name.as_str());
                let entry = set.map_or(Ok(None), |sentence| self.entry(sentence))?;
                Ok(entry.unwrap_or_else(|| camel_case(&field.name)))
            })
            .collect();
        let (keyword, name) = (self.keyword(), &self.state_name);
        let type_name = self.expressions.type_name(&state.phrase);
        lines.push(format!(
            "{INDENT}{keyword} {name}: {type_name} = {{ {} }};",
            entries?.join(", ")
        ));
        lines.extend(self.block_lines(creation.rest, 1)?);
        Ok(lines)
    }

    /// The new state that another creation gives.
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
        Ok(format!("{}({values})", self.expressions.item_name(item)))
    }

    /// The item that lists the events the game reports.
    pub(super) fn events(&self) -> Written<&'g HywayItem> {
        let mut items = self.scope.game.items.iter();
        let events = items.find(|item| item.kind == EVENTS);
        found(events, || "the events the game reports".to_owned())
    }

    /// The key an `add` or `set` gives the next state; `None` for any other sentence.
    pub(super) fn entry(&self, sentence: &HywaySentence) -> Written<Option<String>> {
        change(self.scope, sentence)?
            .map(|change| change_entry(&self.expressions, &self.state_name, &change))
            .transpose()
    }

    fn block_lines(&self, sentences: &[HywaySentence], depth: usize) -> Written<Vec<String>> {
        let sifted = sifted_lists(self.scope, sentences);
        let mut lines = Vec::new();
        for run in change_runs(&self.scope.game.items, sentences) {
            match run {
                Run::Changes(changes) => lines.push(self.change_line(&changes, depth)?),
                Run::Single(place) => match &sifted[place] {
                    Sifted::Apart => lines.extend(self.single_lines(&sentences[place], depth)?),
                    Sifted::Loop(sift) => lines.extend(self.sift_lines(sift, depth)?),
                    Sifted::Held => {}
                },
            }
        }
        Ok(lines)
    }

    /// Changes that do not depend on one another, made at once so that the state is copied once.
    fn change_line(&self, changes: &[&HywaySentence], depth: usize) -> Written {
        let mut entries = Vec::with_capacity(changes.len());
        for sentence in changes {
            if !self.is_stepped() {
                return Err(self.stray(sentence));
            }
            entries.extend(self.entry(sentence)?);
        }
        let name = &self.state_name;
        let (indent, entries) = (indentation(depth), entries.join(", "));
        Ok(format!("{indent}{name} = {{ ...{name}, {entries} }};"))
    }

    /// The lines of a sentence by itself, after which a name it proves is there is taken as such.
    fn single_lines(&self, sentence: &HywaySentence, depth: usize) -> Written<Vec<String>> {
        let lines = self.sentence_lines(sentence, depth)?;
        narrow_name(self.scope, sentence);
        Ok(lines)
    }

    fn sentence_lines(&self, sentence: &HywaySentence, depth: usize) -> Written<Vec<String>> {
        match &sentence.kind {
            Kind::When(branches) => return self.when_lines(branches, depth),
            Kind::Each {
                name,
                list,
                sentences,
            } => return self.each_lines(name, (list, sentences), depth),
            _ => {}
        }
        let statements = self.statements(sentence)?;
        if let Some(guard) = &sentence.guard {
            return self.guarded_lines(guard, &statements, depth);
        }
        let indent = indentation(depth);
        Ok(statements.iter().map(|s| format!("{indent}{s}")).collect())
    }

    fn guarded_lines(
        &self,
        guard: &HywayGuard,
        statements: &[String],
        depth: usize,
    ) -> Written<Vec<String>> {
        let condition = self.expressions.condition(&guard.condition, guard.word)?;
        Ok(block(&format!("if ({condition})"), statements, depth))
    }

    fn when_lines(&self, branches: &[HywayBranch], depth: usize) -> Written<Vec<String>> {
        let indent = indentation(depth);
        let mut lines = Vec::new();
        for (index, branch) in branches.iter().enumerate() {
            let start = if index == 0 { "" } else { "} else " };
            let condition = match &branch.condition {
                Some(condition) => {
                    let held = self
                        .expressions
                        .condition(condition, HywayGuardWord::When)?;
                    format!("if ({held}) ")
                }
                None => String::new(),
            };
            lines.push(format!("{indent}{start}{condition}{{"));
            // What the condition says is there is no longer maybe nothing inside the branch.
            let present = branch
                .condition
                .as_ref()
                .map_or_else(Vec::new, |condition| present_names(self.scope, condition));
            lines.extend(
                self.scope
                    .with_locals(&present, || self.block_lines(&branch.sentences, depth + 1))?,
            );
        }
        lines.push(format!("{indent}}}"));
        Ok(lines)
    }

    /// A block run once per item of a list or whole number of a run, whose name holds it meanwhile.
    fn each_lines(
        &self,
        name: &str,
        (list, sentences): (&HywayExpression, &[HywaySentence]),
        depth: usize,
    ) -> Written<Vec<String>> {
        let list_type = type_of(self.scope, list)?;
        let item = (name.to_owned(), type_names::item(&list_type).to_owned());
        let (path, inner) = self.scope.with_locals(&[item], || {
            let path = self.expressions.path(name)?;
            Written::Ok((path, self.block_lines(sentences, depth + 1)?))
        })?;
        let indent = indentation(depth);
        let mut lines = vec![format!("{indent}{} {{", self.for_head(&path, list)?)];
        lines.extend(inner);
        lines.push(format!("{indent}}}"));
        Ok(lines)
    }

    /// The head of a loop whose `path` holds each item of a list or whole number of a run.
    pub(super) fn for_head(&self, path: &str, list: &HywayExpression) -> Written {
        Ok(if let HywayExpression::Range { from, to } = list {
            let from = self.expressions.value(from, "")?;
            let to = self.expressions.value(to, "")?;
            format!("for (let {path} = {from}; {path} < {to}; {path}++)")
        } else {
            let list = self.expressions.value(list, "")?;
            format!("for (const {path} of {list})")
        })
    }

    /// A refusal of a sentence that the item may not hold.
    pub(super) fn stray(&self, sentence: &HywaySentence) -> crate::hyway::HywayError {
        let (text, phrase) = (&sentence.text, &self.scope.item.phrase);
        debug_assert!(is_written_kind(self.scope.item) || is_board(self.scope.item));
        refusal(format!("hyway cannot write \"{text}\" in \"{phrase}\""))
    }
}

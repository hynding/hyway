use super::{PageView, PageWriter, SNAPSHOT};
use crate::hyway::named_words::is_word;
use crate::hyway::writing::change::change;
use crate::hyway::writing::engine::{Done, Given};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::typescript::{change_entry, doc_lines, ExpressionWriter};
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{HywaySentence, HywaySentenceKind as Kind};
use crate::patterns::naming_conventions::camel_case;

/// Whether `code` calls the function or hands it on, and does not only say its name.
fn is_done(code: &str, name: &str) -> bool {
    code.match_indices(name).any(|(start, _)| {
        let is_part = |c: char| is_word(c) || c == '.' || c == '"';
        let rest = &code[start + name.len()..];
        !code[..start].ends_with(is_part) && rest.starts_with(['(', ')', ','])
    })
}

/// Refuses what starts the page's state when a sentence of it does anything but give a field, and
/// when nothing gives one of the fields.
fn refuse_wrong_start(view: &PageView) -> Written<()> {
    let PageView { start, fields, .. } = view;
    let phrase = &start.phrase;
    let is_setting = |sentence: &HywaySentence| {
        let is_known = matches!(sentence.kind, Kind::Set { .. } | Kind::Let { .. });
        sentence.guard.is_none() && is_known
    };
    if let Some(other) = start.sentences.iter().find(|said| !is_setting(said)) {
        let text = &other.text;
        return Err(refusal(format!(
            "hyway cannot write \"{text}\" in \"{phrase}\" of a page, which only sets its fields"
        )));
    }
    let is_set = |name: &str| {
        let mut sentences = start.sentences.iter();
        sentences.any(|said| matches!(&said.kind, Kind::Set { field, .. } if field == name))
    };
    match fields.iter().find(|field| !is_set(&field.name)) {
        Some(missing) => Err(refusal(format!(
            "hyway cannot write \"{phrase}\": it does not set \"{}\"",
            missing.name
        ))),
        None => Ok(()),
    }
}

impl PageWriter<'_> {
    /// The function that gives the page's state for a game that has just started, which is dealt
    /// first. Fails for a field of the page that nothing sets, and for a sentence that does
    /// anything but that.
    fn dealt_code(&self, view: &PageView) -> Written {
        refuse_wrong_start(view)?;
        let PageView { start, options, .. } = view;
        let scope = Scope::new(self.scope.game, start);
        let expressions = ExpressionWriter::new(&scope, SNAPSHOT, SNAPSHOT);
        let taken = if options.is_empty() {
            ""
        } else {
            ", options: ViewOptions"
        };
        let mut lines = doc_lines(&start.description, "");
        lines.push(format!(
            "function {}(engine: Engine{taken}): View {{\nconst snapshot = engine.snapshot();",
            camel_case(&start.phrase)
        ));
        for sentence in &start.sentences {
            if let Kind::Let { name, value } = &sentence.kind {
                lines.push(expressions.declaration(name, value)?);
            }
        }
        lines.push(
            "return {\n...snapshot,\nengine,\nevents: [],\nwaiting: [],\ndealing: true,\nisPlaying: true,"
                .to_owned(),
        );
        lines.extend(options.iter().map(|option| {
            let name = camel_case(&option.name);
            format!("{name}: options.{name},")
        }));
        for sentence in &start.sentences {
            if let Some(change) = change(&scope, sentence)? {
                let entry = change_entry(&expressions, SNAPSHOT, &change)?;
                lines.push(format!("{entry},"));
            }
        }
        lines.extend(["};".to_owned(), "}".to_owned()]);
        Ok(lines.join("\n"))
    }

    /// What the engine does as a function of a page with a state of its own, which gives the next
    /// state. It does nothing while something plays out, unless it starts another game.
    fn done_code(&self, view: &PageView, done: &Done) -> String {
        let is_starting = done.is_starting();
        let name = camel_case(done.name);
        let mut names = Vec::new();
        let mut taken = String::new();
        for given in done.host_inputs() {
            let input_name = camel_case(&given.input.name);
            let type_name = self.expressions.type_name(&given.input.type_name);
            taken.extend([", ", &input_name, ": ", &type_name]);
            names.push(input_name);
        }
        let call = format!("state.engine.{name}({})", names.join(", "));
        let description = if is_starting {
            &[]
        } else {
            done.item.description.as_slice()
        };
        let mut lines = doc_lines(description, "");
        lines.push(format!("function {name}(state: View{taken}): View {{"));
        lines.push(if is_starting {
            let start = camel_case(&view.start.phrase);
            let options = if view.options.is_empty() { "" } else { ", state" };
            format!("{call};\nreturn {start}(state.engine{options});")
        } else if done.gives == Given::Events {
            format!(
                "if (state.isPlaying) return state;\nconst events = {call};\nreturn {{ ...state, ...state.engine.snapshot(), ...getPlaying(events) }};"
            )
        } else {
            format!(
                "if (state.isPlaying) return state;\n{call};\nreturn {{ ...state, ...state.engine.snapshot() }};"
            )
        });
        lines.push("}".to_owned());
        lines.join("\n")
    }

    /// The functions that start a game and have the engine do what the `code` of the page asks of
    /// it, for a page with a state of its own; none for another.
    pub(super) fn view_action_blocks(&self, code: &str) -> Written<Vec<String>> {
        let Some(view) = &self.plan.view else {
            return Ok(Vec::new());
        };
        let mut blocks = vec![self.dealt_code(view)?];
        for done in &self.plan.engine.does {
            let is_own = self
                .plan
                .file
                .items
                .iter()
                .any(|item| item.phrase == done.name);
            if !is_own && is_done(code, &camel_case(done.name)) {
                blocks.push(self.done_code(view, done));
            }
        }
        Ok(blocks)
    }
}

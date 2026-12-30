//! What the page's buttons ask the game and how it answers, at once or step by step.

use super::page_plan::asked;
use super::{control_id, PageWriter};
use crate::hyway::page::{HywayPageButton, HywayPagePlayed};
use crate::hyway::type_names;
use crate::hyway::writing::reference::field_type;
use crate::hyway::writing::stateless::is_stateless;
use crate::hyway::writing::{found, refusal, Written};
use crate::patterns::naming_conventions::camel_case;

impl PageWriter<'_> {
    /// The text that the page's item a button is answered by makes of what the engine works out,
    /// which the written code has in `given`. Fails for a question the engine does not work out,
    /// and for an answer that is no item of the page which makes a text of it.
    fn answer_call(&self, button: &HywayPageButton, given: &str) -> Written {
        let phrase = &button.action.phrase;
        let Some(answer) = &button.answer else {
            let name = &button.name;
            return Err(refusal(format!(
                "hyway cannot show what \"{name}\" asks: it says no \"answered by\""
            )));
        };
        let type_name = &asked(&self.plan.engine, phrase)?.type_name;
        let mut items = self.plan.file.items.iter();
        let item = found(items.find(|item| item.phrase == *answer), || {
            format!("\"{answer}\" among the page's own items")
        })?;
        let is_taking = matches!(&*item.inputs, [input] if input.type_name == *type_name);
        if !is_taking || item.provides.as_deref() != Some(type_names::TEXT) {
            return Err(refusal(format!(
                "hyway cannot answer \"{phrase}\" by \"{answer}\": it must take {type_name} and provide text"
            )));
        }
        let name = self.expressions.item_name(item);
        if is_stateless(self.scope.game, item) {
            return Ok(format!("{name}({given})"));
        }
        let snapshot = if self.plan.kept.is_some() {
            "getView()"
        } else {
            "engine.snapshot()"
        };
        Ok(format!("{name}({snapshot}, {given})"))
    }

    /// What answers one question: a page that keeps something keeps nothing but this answer from
    /// then on, where the button says so.
    fn question(&self, button: &HywayPageButton) -> Written {
        let asked = format!("engine.{}()", camel_case(&button.action.phrase));
        if self.plan.kept.is_none() {
            return Ok(format!("() => {}", self.answer_call(button, &asked)?));
        }
        let Some(kept) = &button.kept else {
            let answer = self.answer_call(button, &asked)?;
            return Ok(format!("() => {{ report(); return {answer}; }}"));
        };
        let name = camel_case(kept);
        let answer = self.answer_call(button, &format!("kept.{name}"))?;
        Ok(format!(
            "() => {{ kept = {{ ...NOTHING_KEPT, {name}: {asked} }}; return {answer}; }}"
        ))
    }

    /// What the page's buttons ask the game, each with the text of its answer; none for a page
    /// whose buttons ask nothing.
    pub(super) fn question_lines(&self) -> Written<Vec<String>> {
        let asking = self.plan.buttons().filter(|button| {
            button.played.is_none() && (button.answer.is_some() || button.kept.is_some())
        });
        let mut lines = Vec::new();
        for button in asking {
            let question = self.question(button)?;
            lines.push(format!("\"{}\": {question},", control_id(&button.name)));
        }
        Ok(entry_lines("questions", lines))
    }

    /// What does a button's action once, with the fields of a step of `step_type` its inputs are
    /// named for.
    fn step(&self, played: &HywayPagePlayed, step_type: &str) -> Written {
        let phrase = &played.phrase;
        let mut names = Vec::new();
        for given in self.engine_action(phrase)?.host_inputs() {
            let (name, type_name) = (&given.input.name, &given.input.type_name);
            if field_type(self.scope, step_type, name) != Some(type_name) {
                return Err(refusal(format!(
                    "hyway cannot play \"{phrase}\": {step_type} has no {type_name} \"{name}\""
                )));
            }
            names.push(format!("step.{}", camel_case(name)));
        }
        let call = format!("engine.{}({})", camel_case(phrase), names.join(", "));
        self.reported(phrase, &call)
    }

    fn play(&self, button: &HywayPageButton, played: &HywayPagePlayed) -> Written {
        let phrase = &button.action.phrase;
        let type_name = &asked(&self.plan.engine, phrase)?.type_name;
        let list = type_names::present(type_name);
        if !type_names::is_list(list) {
            return Err(refusal(format!(
                "hyway cannot play \"{phrase}\", which is no list"
            )));
        }
        let steps = if type_names::is_optional(type_name) {
            "(asked ?? [])"
        } else {
            "asked"
        };
        let mut lines = vec!["() => {".to_owned()];
        if self.plan.kept.is_some() {
            lines.push("report();".to_owned());
        }
        let step = self.step(played, type_names::item(list))?;
        lines.extend([
            format!("const asked = engine.{}();", camel_case(phrase)),
            "return {".to_owned(),
            format!("answer: {},", self.answer_call(button, "asked")?),
            format!("ms: {},", played.ms),
            format!("steps: {steps}.map((step) => () => {{ {step} }}),"),
            "};".to_owned(),
            "}".to_owned(),
        ]);
        Ok(lines.join("\n"))
    }

    /// What the page's buttons play step by step; none for a page whose buttons play nothing.
    /// Fails for what is no list, and when its items lack what the action takes.
    pub(super) fn play_lines(&self) -> Written<Vec<String>> {
        let mut lines = Vec::new();
        for button in self.plan.buttons() {
            if let Some(played) = &button.played {
                let play = self.play(button, played)?;
                lines.push(format!("\"{}\": {play},", control_id(&button.name)));
            }
        }
        Ok(entry_lines("plays", lines))
    }
}

/// The entry called `name` that is an object of `lines`; none when it would be empty.
fn entry_lines(name: &str, mut lines: Vec<String>) -> Vec<String> {
    if !lines.is_empty() {
        lines.insert(0, format!("{name}: {{"));
        lines.push("},".to_owned());
    }
    lines
}

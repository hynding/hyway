//! What does something to the game when the player asks for it.

use super::{PageWriter, SNAPSHOT};
use crate::hyway::page::{HywayAction, HywayPageAction};
use crate::hyway::writing::choice_word::choice_word;
use crate::hyway::writing::engine::{Done, Given};
use crate::hyway::writing::item_kinds::is_stateful;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayInput};
use crate::patterns::naming_conventions::camel_case;

/// What the page has for an action that says no values: the name the written code calls it by, and
/// its type.
#[derive(Debug, Clone, Copy)]
pub struct Handed {
    pub name: &'static str,
    pub type_name: &'static str,
}

/// What puts in place of the page's state the one a function makes of it.
fn change_code(name: &str, values: &[String]) -> String {
    if values.is_empty() {
        return format!("change({name});");
    }
    let values = values.join(", ");
    format!("change(({SNAPSHOT}) => {name}({SNAPSHOT}, {values}));")
}

impl PageWriter<'_> {
    /// What the engine does under the name `phrase`. Fails when it does no such thing.
    pub(super) fn engine_action(&self, phrase: &str) -> Written<&Done<'_>> {
        let mut does = self.plan.engine.does.iter();
        found(does.find(|done| done.name == phrase), || {
            format!("\"{phrase}\" among what the engine does")
        })
    }

    /// What an action takes: that of the page's own transition `phrase`, or of what the engine does
    /// under that name. Fails when neither is there.
    fn action_inputs(&self, phrase: &str) -> Written<Vec<&HywayInput>> {
        let own = self.scope.game.items.get(phrase);
        let own = own.filter(|item| self.plan.view.is_some() && is_stateful(item));
        if let Some(own) = own {
            return Ok(own.inputs.iter().collect());
        }
        let inputs = self.engine_action(phrase)?.host_inputs();
        Ok(inputs.map(|given| given.input).collect())
    }

    /// Whether a value may be handed to an input: one of its choice's words, or a value of its
    /// type.
    fn is_fitting(&self, value: &HywayExpression, type_name: &str) -> Written<bool> {
        let given = type_of(self.scope, value)?;
        if type_names::is_number(type_name) {
            return Ok(type_names::is_number(&given));
        }
        Ok(given == type_name || choice_word(self.scope, value, type_name).is_some())
    }

    /// Whether what an action says, or else what the page has for it, is all it takes.
    fn is_given(
        &self,
        inputs: &[HywayExpression],
        (taken, handed): (&[&HywayInput], &[Handed]),
    ) -> Written<bool> {
        if inputs.is_empty() {
            let taken = taken.iter().map(|input| input.type_name.as_str());
            return Ok(taken.eq(handed.iter().map(|given| given.type_name)));
        }
        if taken.len() != inputs.len() {
            return Ok(false);
        }
        for (value, input) in inputs.iter().zip(taken) {
            if !self.is_fitting(value, &input.type_name)? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    /// What an action is handed, as code. Fails when nothing does the action, and when it takes
    /// anything else.
    fn action_values(&self, action: &HywayAction, handed: &[Handed]) -> Written<Vec<String>> {
        let HywayAction { phrase, inputs } = action;
        let taken = self.action_inputs(phrase)?;
        if !self.is_given(inputs, (&taken, handed))? {
            let types: Vec<&str> = taken.iter().map(|input| &*input.type_name).collect();
            let wanted = if types.is_empty() {
                "nothing".to_owned()
            } else {
                types.join(", ")
            };
            return Err(refusal(format!(
                "hyway cannot do \"{phrase}\" there: it takes {wanted}"
            )));
        }
        if inputs.is_empty() {
            return Ok(handed.iter().map(|given| given.name.to_owned()).collect());
        }
        let values = inputs.iter().zip(taken);
        values
            .map(|(value, input)| self.expressions.value(value, &input.type_name))
            .collect()
    }

    /// The `call` that does `phrase` as statements: on a page that keeps something, one that
    /// reports what happened, which takes the place of what was kept.
    pub(super) fn reported(&self, phrase: &str, call: &str) -> Written {
        let kept = self.plan.kept.as_ref();
        let Some(kept) = kept.filter(|_| !self.plan.is_kept_over(phrase)) else {
            return Ok(format!("{call};"));
        };
        if kept.event_type.is_empty() {
            return Ok(format!("{call}; report();"));
        }
        let done = self.engine_action(phrase)?;
        Ok(if done.gives == Given::Events {
            format!("report({call});")
        } else {
            format!("{call}; report();")
        })
    }

    /// What does an action, as statements. `handed` is what the page has for one that says no
    /// values. Fails when nothing does the action, and when it takes anything else.
    pub fn action_statement(&self, action: &HywayAction, handed: &[Handed]) -> Written {
        let values = self.action_values(action, handed)?;
        let name = camel_case(&action.phrase);
        if self.plan.view.is_some() {
            return Ok(change_code(&name, &values));
        }
        let call = format!("engine.{name}({})", values.join(", "));
        self.reported(&action.phrase, &call)
    }

    /// What does an action, as statements, which a guard leaves undone while it does not hold: it
    /// reads the snapshot in scope.
    pub(super) fn guarded_statement(&self, does: &HywayPageAction, handed: &[Handed]) -> Written {
        let statement = self.action_statement(&does.action, handed)?;
        let Some(guard) = &does.guard else {
            return Ok(statement);
        };
        let condition = self.expressions.condition(&guard.condition, guard.word)?;
        Ok(if self.plan.kept.is_some() {
            format!("if ({condition}) {{ {statement} }}")
        } else {
            format!("if ({condition}) {statement}")
        })
    }
}

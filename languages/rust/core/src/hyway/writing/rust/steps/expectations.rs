use super::{kept_type, parsing_names};
use crate::hyway::writing::rust::{ExpressionWriter, LANGUAGE};
use crate::hyway::writing::steps::{comparison, Comparison, GameSteps, StepPlan};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord};
use HywayExpression as E;

/// The macros that compare two values and show both when they are not as they should be.
const EQUAL: &str = "assert_eq";
const DIFFERENT: &str = "assert_ne";

/// Writes what a step expects as Rust.
#[derive(Clone, Copy)]
pub struct Expectations<'e, 's, 'g> {
    pub steps: &'e GameSteps<'g>,
    pub plan: &'e StepPlan<'s>,
    pub expressions: &'e ExpressionWriter<'e, 's>,
}

impl Expectations<'_, '_, '_> {
    /// The line that checks what a step expects of `condition`: that it holds for the word `when`,
    /// and that it does not for `unless`.
    pub fn expected(&self, condition: &HywayExpression, word: HywayGuardWord) -> Written {
        let is_negated = word == HywayGuardWord::Unless;
        // `is`, and `is not` or `expect not`, as the macro Clippy asks for.
        let (compared, is_different) = match condition {
            E::Not(value) => (&**value, !is_negated),
            _ => (condition, is_negated),
        };
        let assertion = if is_different { DIFFERENT } else { EQUAL };
        if let E::Is { left, right } = compared {
            if let Some(line) = self.equal((left, right), assertion)? {
                return Ok(line);
            }
            if self.is_empty_list(left, right) {
                // Clippy asks for the list itself, so that a failure shows what it held.
                let list = self.expressions.value(left, "")?;
                return Ok(format!("{assertion}!({list}.as_slice(), []);"));
            }
        }
        let written = match condition {
            E::Has { list, item } if self.plan.is_compared(item) => {
                let mark = if is_negated { "!" } else { "" };
                format!("{mark}{}", self.holding(list, item)?)
            }
            _ => self.expressions.condition(condition, word)?,
        };
        Ok(format!("assert!({written});"))
    }

    /// Whether a list has a value that a scenario writes as the placeholder says.
    fn holding(&self, list: &HywayExpression, item: &HywayExpression) -> Written {
        let list_type = type_of(&self.plan.scope, list)?;
        let form = self.steps.form(type_names::item(&list_type))?;
        let writer = parsing_names::writer(&form.base, form.kind);
        let items = parsing_names::items(&form, &self.expressions.ownership);
        let list = self.expressions.value(list, "")?;
        let sought = self.expressions.value(item, "")?;
        Ok(format!(
            "{list}{items}.any(|each| {writer}(each) == {sought})"
        ))
    }

    /// Two values a failure of the macro `assertion` should show side by side; `None` for any other
    /// comparison.
    fn equal(&self, (left, right): (&E, &E), assertion: &str) -> Written<Option<String>> {
        let scope = &self.plan.scope;
        let expressions = self.expressions;
        let type_name = type_of(scope, left)?;
        if self.plan.is_compared(right) {
            let form = self.steps.form(&type_name)?;
            let actual = expressions.value(left, "")?;
            let written = parsing_names::written(&form, &expressions.ownership, &actual);
            let expected = expressions.value(right, "")?;
            return Ok(Some(format!("{assertion}!({written}, {expected});")));
        }
        if comparison(scope, left, right)? == Comparison::Check {
            return Ok(None);
        }
        let expected = if self.is_lent(right) {
            format!("*{}", expressions.value(right, &type_name)?)
        } else {
            let wanted = expressions.numbers.natural(left)?;
            expressions.given(right, &type_name, &wanted)?
        };
        let actual = expressions.value(left, "")?;
        Ok(Some(format!("{assertion}!({actual}, {expected});")))
    }

    /// Whether `value` is a name the world lends the step, one an earlier step kept.
    fn is_lent(&self, value: &HywayExpression) -> bool {
        let E::Name(name) = value else {
            return false;
        };
        let kept = self.steps.kept_name(name);
        let is_lent =
            kept.is_some_and(|kept| !kept_type(self.steps.game, kept, &str::to_owned).is_changed);
        is_lent && self.plan.placeholder(value).is_none()
    }

    /// Whether `left is right` asks whether a list kept as a `Vec`, which has a slice, is empty.
    fn is_empty_list(&self, left: &HywayExpression, right: &HywayExpression) -> bool {
        let (E::Name(name), E::Name(empty)) = (left, right) else {
            return false;
        };
        let mut fields = self.steps.game.state.fields.iter();
        let field = fields.find(|field| field.name == *name);
        let is_plain = field.is_none_or(|field| !field.keys.contains_key(LANGUAGE));
        empty == "empty" && (is_plain || self.plan.scope.local(name).is_some())
    }
}

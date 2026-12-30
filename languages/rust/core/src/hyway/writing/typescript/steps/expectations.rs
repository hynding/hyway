use super::parsing_names;
use crate::hyway::writing::steps::{comparison, Comparison, GameSteps, StepPlan};
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::ExpressionWriter;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord};

/// The variable for a value that is worked out and may be nothing, so that it is worked out once.
const FOUND: &str = "found";

/// Writes what a step expects as TypeScript.
struct Expectations<'e, 's, 'g> {
    steps: &'e GameSteps<'g>,
    plan: &'e StepPlan<'s>,
    expressions: &'e ExpressionWriter<'e, 's>,
}

impl Expectations<'_, '_, '_> {
    /// The condition a step expects to hold, or not to hold.
    fn asserted(&self, condition: &HywayExpression, word: HywayGuardWord) -> Written<Vec<String>> {
        let condition = self.expressions.condition(condition, word)?;
        Ok(vec![format!("assert.ok({condition});")])
    }

    /// Two values a failure should show side by side; `None` for any other comparison.
    fn equal(
        &self,
        left: &HywayExpression,
        right: &HywayExpression,
    ) -> Written<Option<Vec<String>>> {
        let scope = &self.plan.scope;
        let assertion = match comparison(scope, left, right)? {
            Comparison::Check => return Ok(None),
            Comparison::Whole => "deepEqual",
            Comparison::Plain => "equal",
        };
        let type_name = type_of(scope, left)?;
        let actual = self.expressions.value(left, "")?;
        let expected = self.expressions.value(right, &type_name)?;
        if self.plan.is_compared(right) {
            return self.compared(&actual, &type_name, &expected).map(Some);
        }
        Ok(Some(vec![format!(
            "assert.{assertion}({actual}, {expected});"
        )]))
    }

    /// A value compared with a placeholder as the scenario writes it.
    fn compared(&self, actual: &str, type_name: &str, expected: &str) -> Written<Vec<String>> {
        let form = self.steps.form(type_name)?;
        let is_found_once = form.is_optional && !form.is_list && actual.ends_with(')');
        let read = if is_found_once { FOUND } else { actual };
        let written = parsing_names::written(&form, read);
        let mut lines = Vec::new();
        if is_found_once {
            lines.push(format!("const {FOUND} = {actual};"));
        }
        lines.push(format!("assert.equal({written}, {expected});"));
        Ok(lines)
    }

    /// Whether a list has a value that a scenario writes as the placeholder says, after `mark`.
    fn holding(
        &self,
        (list, item): (&HywayExpression, &HywayExpression),
        mark: &str,
    ) -> Written<Vec<String>> {
        let list_type = type_of(&self.plan.scope, list)?;
        let form = self.steps.form(type_names::item(&list_type))?;
        let writer = parsing_names::writer(&form.base, form.kind);
        let list = self.expressions.value(list, "")?;
        let sought = self.expressions.value(item, "")?;
        Ok(vec![format!(
            "assert.ok({mark}{list}.some((each) => {writer}(each) === {sought}));"
        )])
    }
}

/// The lines that check what a step expects of `condition`: that it holds for the word `when`, and
/// that it does not for `unless`.
pub fn expected_lines(
    (steps, plan): (&GameSteps, &StepPlan),
    expressions: &ExpressionWriter,
    (condition, word): (&HywayExpression, HywayGuardWord),
) -> Written<Vec<String>> {
    let expectations = Expectations {
        steps,
        plan,
        expressions,
    };
    let is_negated = word == HywayGuardWord::Unless;
    match condition {
        HywayExpression::Is { left, right } if !is_negated => {
            match expectations.equal(left, right)? {
                Some(lines) => Ok(lines),
                None => expectations.asserted(condition, word),
            }
        }
        HywayExpression::Has { list, item } if plan.is_compared(item) => {
            expectations.holding((list, item), if is_negated { "!" } else { "" })
        }
        _ => expectations.asserted(condition, word),
    }
}

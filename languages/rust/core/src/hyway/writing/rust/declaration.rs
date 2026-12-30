use super::ExpressionWriter;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::HywayExpression;
use HywayExpression as E;

/// Whether the value is a list made item by item.
fn is_collected(value: &HywayExpression) -> bool {
    matches!(
        value,
        E::Each { .. }
            | E::Carried { .. }
            | E::Those { .. }
            | E::Without { .. }
            | E::Followed { .. }
    )
}

impl ExpressionWriter<'_, '_> {
    /// A `let` as Rust. The name holds its value's type, and its number type, from here on.
    pub fn declaration(&self, name: &str, value: &HywayExpression) -> Written {
        let type_name = type_of(self.scope, value)?;
        let unmade = self.unmade(name, value)?;
        let written = match &unmade {
            Some(_) => String::new(),
            None => self.named_value(name, (value, &type_name))?,
        };
        self.numbers.introduce(name, value)?;
        self.scope.set_local(name, &type_name);
        if let Some(unmade) = unmade {
            return Ok(unmade);
        }
        // A list made item by item does not say what it is collected into, so the name says it.
        let kept = if is_collected(value) { ": Vec<_>" } else { "" };
        Ok(format!("let {}{kept} = {written};", self.path(name)?))
    }

    /// The value a name is given: a borrow of an item that stays in its list, or a value of its own.
    fn named_value(&self, name: &str, (value, type_name): (&HywayExpression, &str)) -> Written {
        if !self.ownership.is_lendable(value)? {
            return self.given(value, type_name, "");
        }
        let lent = format!("&{}", self.value(value, type_name)?);
        self.ownership.lend(name);
        Ok(lent)
    }
}

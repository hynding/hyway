use super::ExpressionWriter;
use crate::hyway::writing::change::{Change, ChangeKind};
use crate::hyway::writing::terms::compared;
use crate::hyway::writing::Written;
use crate::patterns::naming_conventions::camel_case;

/// One key of the next state: a list with the value added, a number raised by it, or the value.
pub fn change_entry(expressions: &ExpressionWriter, state_name: &str, change: &Change) -> Written {
    let key = camel_case(change.field);
    // An input of the same name hides the field, but what is added to is the field.
    let path = format!("{state_name}.{key}");
    let value = expressions.value(change.value, &change.type_name)?;
    Ok(match change.kind {
        ChangeKind::Append => format!("{key}: [...{path}, {value}]"),
        ChangeKind::Increase => {
            format!("{key}: {path} + {}", compared(value, change.value))
        }
        ChangeKind::Assign if key == value => key,
        ChangeKind::Assign => format!("{key}: {value}"),
    })
}

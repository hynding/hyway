use super::{snake_name, ExpressionWriter};
use crate::hyway::writing::local_words::local_words;
use crate::hyway::writing::narrowed_name::{narrowed_field, narrowed_name};
use crate::hyway::writing::reference::{reference, Owner};
use crate::hyway::writing::{found, Written};
use crate::hyway::{type_names, HywayExpression, HywaySentence};

/// What a narrowed name stands for.
struct Narrowed {
    /// The type it has while it may still be nothing.
    type_name: String,
    is_field: bool,
    /// Whether it only borrows what stays in the state.
    is_lent: bool,
}

/// The sentences that leave a method when something is nothing, after which a name holds what is
/// there: a name introduced before, or a field of the state, which gets a name.
impl ExpressionWriter<'_, '_> {
    /// The name the sentence leaves holding what is there, which a field gets only where the rest
    /// of its block reads it (`read`); `None` for any other sentence.
    pub(super) fn narrowed<'n>(
        &self,
        sentence: &'n HywaySentence,
        read: &[&str],
    ) -> Option<&'n str> {
        let field = narrowed_field(self.scope, sentence).filter(|field| read.contains(field));
        field.or_else(|| narrowed_name(self.scope, sentence))
    }

    /// Reads a field that had a name in a block from the state again, after the block.
    pub(super) fn end_field(&self, field: &str) {
        self.scope.remove_local(field);
        self.numbers.remove_local(field);
        self.ownership.end_lending(field);
    }

    /// The name holding what is there from here on, and what is done first when nothing is.
    pub(super) fn present_lines(
        &self,
        narrowed: &str,
        inner: Vec<String>,
        indent: &str,
    ) -> Written<Vec<String>> {
        let Narrowed {
            type_name, is_lent, ..
        } = self.narrowed_type(narrowed)?;
        let value = self.path(narrowed)?;
        let name = snake_name(&local_words(narrowed, &type_name));
        // Nothing given for nothing is what `?` says, which Clippy asks for.
        if matches!(inner.as_slice(), [only] if only.trim() == "return None;") {
            let lent = if is_lent { ".as_ref()" } else { "" };
            return Ok(vec![format!("{indent}let {name} = {value}{lent}?;")]);
        }
        let lent = if is_lent { "&" } else { "" };
        let mut lines = vec![format!("{indent}let Some({name}) = {lent}{value} else {{")];
        lines.extend(inner);
        lines.push(format!("{indent}}};"));
        Ok(lines)
    }

    /// Takes a narrowed name as one that holds what is there, from here on, and says whether it is a
    /// field, whose name ends with its block.
    pub(super) fn keep_present(&self, narrowed: &str) -> Written<bool> {
        let Narrowed {
            type_name,
            is_field,
            is_lent,
        } = self.narrowed_type(narrowed)?;
        let kept = HywayExpression::Name(narrowed.to_owned());
        let kept = self.numbers.natural(&kept)?;
        self.numbers.set_local(narrowed, kept);
        if is_lent {
            self.ownership.lend(narrowed);
        }
        let present = type_names::present(&type_name);
        self.scope.set_local(narrowed, present);
        Ok(is_field)
    }

    fn narrowed_type(&self, name: &str) -> Written<Narrowed> {
        let named = found(reference(self.scope, name), || {
            format!("the name \"{name}\"")
        })?;
        let is_field = named.owner == Owner::State;
        let is_lent = is_field && !self.ownership.is_copied(&named.type_name);
        Ok(Narrowed {
            type_name: named.type_name,
            is_field,
            is_lent,
        })
    }
}

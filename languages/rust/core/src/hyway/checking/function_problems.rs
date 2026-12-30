use super::{
    dialect_type, own_type, written_call, CheckedLanguage, DeclaredInput, WrittenCall, WrittenInput,
};
use crate::hyway::{type_names, HywayExport, HywayItem};

const SEPARATOR: &str = "::";
/// What a constructor gives: the type it is declared in, which the wrapping calls by its trait.
const OWN_TYPE: &str = "Self";

/// A wrapped function: its wrapping, how its language reaches it, and that language.
pub struct WrappedFunction<'w> {
    pub item: &'w HywayItem,
    pub wrapped: &'w HywayExport,
    pub checked: &'w CheckedLanguage<'w>,
}

impl WrappedFunction<'_> {
    /// What is wrong with the input the wrapping hands over as `written`, the one at `place`.
    fn input_problem(
        &self,
        written: &WrittenInput,
        (place, declared): (usize, &DeclaredInput),
    ) -> Option<String> {
        let (dialect, name) = (self.checked.dialect, &self.wrapped.name);
        let mut inputs = self.item.inputs.iter();
        let input = inputs.find(|input| input.name == written.name);
        let type_name = input.map_or("", |input| input.type_name.as_str());
        let expected = dialect.input_name(&written.name, type_name);
        let actual = declared.name.as_ref();
        if let Some(actual) = actual.filter(|actual| **actual != expected) {
            let place = place + 1;
            return Some(format!(
                "input {place} of {name} is {actual}, not {expected}"
            ));
        }
        let taken = self.wrapped.taking.get(&written.name).map_or_else(
            || dialect_type(type_name, self.checked),
            |own| own_type(own),
        );
        let is_same =
            dialect.plain_input_type(&declared.type_name) == dialect.plain_input_type(&taken);
        if !is_same {
            let declared = &declared.type_name;
            return Some(format!(
                "{name} takes {expected} as {declared}, not {taken}"
            ));
        }
        let is_borrowed = is_borrow(&declared.type_name);
        let input = &written.name;
        match (is_borrowed, written.is_borrowed) {
            (true, false) => Some(format!(
                "{name} borrows {expected}, so its call needs &_{input}_"
            )),
            (false, true) => Some(format!(
                "{name} takes {expected} whole, so its call needs _{input}_"
            )),
            _ => None,
        }
    }

    fn provided_problem(&self, provides: &str) -> Option<String> {
        let type_name = self.item.provides.as_deref();
        let expected = self.wrapped.provides.as_deref().map_or_else(
            || dialect_type(type_name.unwrap_or(type_names::YES_OR_NO), self.checked),
            own_type,
        );
        let is_expected = provides == OWN_TYPE || provides == expected;
        let name = &self.wrapped.name;
        (!is_expected).then(|| format!("{name} gives {provides}, not {expected}"))
    }

    /// What is wrong with what the `call` hands over to the `declared` inputs, one by one.
    fn input_problems(&self, call: &WrittenCall, declared: &[DeclaredInput]) -> Vec<String> {
        let (count, handed) = (declared.len(), call.inputs.len());
        if handed != count {
            let names = declared.iter();
            let names = names.map(|input| input.name.as_ref().unwrap_or(&input.type_name).as_str());
            let names = names.collect::<Vec<_>>().join(", ");
            let name = &self.wrapped.name;
            return vec![format!(
                "{name} takes {count} inputs ({names}), not {handed}"
            )];
        }
        let inputs = call.inputs.iter().zip(declared.iter().enumerate());
        inputs
            .filter_map(|(written, declared)| self.input_problem(written, declared))
            .collect()
    }
}

/// Whether the type is a borrow of something that is only read.
pub fn is_borrow(type_name: &str) -> bool {
    type_name.starts_with('&') && !type_name.starts_with("&mut ")
}

/// Where a wrapped function and its declaration in `code` part ways: the name it is called by, its
/// inputs' number, names, order and types, whether each is borrowed, and what it gives. An input
/// whose name differs is not looked at further.
pub fn function_problems(subject: &WrappedFunction, code: &str) -> Vec<String> {
    let WrappedFunction {
        item,
        wrapped,
        checked,
    } = subject;
    let name = &wrapped.name;
    let inputs = item.inputs.iter().map(|input| input.name.as_str());
    let call = written_call(wrapped, inputs);
    let path = call.as_ref().map_or(name, |call| &call.path);
    if path.split(SEPARATOR).next() != Some(name) {
        return vec![format!("{name} is called as {path}")];
    }
    let called = path.rsplit(SEPARATOR).next().unwrap_or(name);
    let Some(signature) = checked.dialect.signature(code, called) else {
        return vec![format!("{name} is not declared as a function")];
    };
    let is_counted = |call: &WrittenCall| call.inputs.len() == signature.inputs.len();
    let mut problems = Vec::new();
    if let Some(call) = &call {
        problems = subject.input_problems(call, &signature.inputs);
    }
    if call.as_ref().is_none_or(is_counted) {
        problems.extend(subject.provided_problem(&signature.provides));
    }
    problems
}

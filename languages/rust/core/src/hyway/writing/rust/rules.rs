use super::ExpressionWriter;
use crate::hyway::writing::rule_shape::rule_shape;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayRule};

/// Rules handed to wrapped exports, which only take one so far.
impl ExpressionWriter<'_, '_> {
    /// A rule as a closure. The names it gives hold their types while its value is written.
    pub(super) fn rule(&self, rule: &HywayRule, type_name: &str) -> Written {
        let shape = rule_shape(rule, type_name)?;
        for (name, type_name) in &shape.items {
            let number = self.numbers.library_type(type_name);
            self.numbers.set_local(name, number);
            // An export lends a rule what cannot be copied bit by bit.
            if !self.ownership.is_copied(type_name) {
                self.ownership.lend(name);
            }
        }
        let written = self.scope.with_locals(&shape.items, || {
            let names: Written<Vec<_>> = shape.items.iter().map(|i| self.taken_name(i)).collect();
            let value = if let Some(word) = rule.word {
                self.condition(&rule.value, word)?
            } else {
                let wanted = self.numbers.library_type(&shape.provides);
                self.given(&rule.value, &shape.provides, &wanted)?
            };
            Ok(format!("|{}| {value}", names?.join(", ")))
        });
        for (name, _) in &shape.items {
            self.numbers.remove_local(name);
            self.ownership.end_lending(name);
        }
        written
    }

    /// The name of what a rule is asked about. Rust can tell the type of what it is handed but not,
    /// in a struct of rules, that it is lent.
    fn taken_name(&self, (name, type_name): &(String, String)) -> Written {
        let path = self.path(name)?;
        let is_plain = self.ownership.is_copied(type_name) || type_names::is_list(type_name);
        Ok(if is_plain {
            path
        } else {
            format!("{path}: &{}", self.type_name(type_name))
        })
    }
}

use super::Signature;
use crate::hyway::HywayField;

/// How one language declares what its library exports. `signature`, `fields` and `words` read a
/// file's code as `declared_code` gives it, and give `None` for a name declared as something else.
pub trait Dialect {
    /// What an input of a function is called, by its hyway name and type.
    fn input_name(&self, name: &str, type_name: &str) -> String;
    /// The type of a function handed in, asked about `taken` and giving `provides`.
    fn rule_type(&self, taken: &[String], provides: &str) -> String;
    /// One way of writing an input's type, for the several that callers need not tell apart.
    fn plain_input_type(&self, type_name: &str) -> String;
    /// A field of a shape as it is declared.
    fn field_text(&self, name: &str, type_name: &str) -> String;
    /// A word of a choice as it is declared.
    fn word_text(&self, word: &HywayField) -> String;
    fn signature(&self, code: &str, name: &str) -> Option<Signature>;
    fn fields(&self, code: &str, name: &str) -> Option<Vec<String>>;
    fn words(&self, code: &str, name: &str) -> Option<Vec<String>>;
}

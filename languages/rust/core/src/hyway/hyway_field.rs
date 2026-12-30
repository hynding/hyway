use std::collections::BTreeMap;

/// One field of a shape or one word of a choice.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayField {
    /// The field's name or the choice's word.
    pub name: String,
    /// The field's type, empty when the block gives none.
    pub type_name: String,
    /// Whatever else the field says: `default`, `about`, a language's own spelling.
    pub keys: BTreeMap<String, String>,
    /// What is laid out beneath it as fields of its own: what an event carries.
    pub fields: Vec<HywayField>,
}

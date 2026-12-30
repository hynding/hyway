use std::collections::BTreeMap;

use super::HywayImport;

/// How one language reaches a wrapped export. A type the language writes in its own words and
/// imports nothing for has an empty `name` and `module` and only `written_as`, and what its own
/// syntax does (`In rust, called as _items_[_index_]`) has only `called_as`.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayExport {
    /// The export's name.
    pub name: String,
    /// The module it is imported from.
    pub module: String,
    /// How the type is written where it is used, when that is not its name.
    pub written_as: Option<String>,
    /// Its `called as` line.
    pub called_as: Option<String>,
    /// Its `providing` line: what the export really returns, in the language's own words.
    pub provides: Option<String>,
    /// By input: the type the export takes it as, where a `taking` line says one.
    pub taking: BTreeMap<String, String>,
    /// The export its `equal by` line names for telling two values of the type alike.
    pub equal_by: Option<String>,
    /// What its `called as` line names beside the export, each from its `also importing` line.
    pub also_imported: Vec<HywayImport>,
}

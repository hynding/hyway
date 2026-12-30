/// A name and the module it is brought in from.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayImport {
    /// The name that is brought in.
    pub name: String,
    /// The module that holds it.
    pub module: String,
}

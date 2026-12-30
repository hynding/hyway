use std::collections::BTreeMap;

/// What a project's `hyway.yaml` says.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywaySettings {
    /// The commands that lay out written-out code, by file ending without its dot: each reads the
    /// code from its standard input and gives it back laid out, with `{file}` standing for the
    /// file's path.
    pub formatters: BTreeMap<String, String>,
}

/// Spaces per indentation level when none is given.
pub const DEFAULT_YAML_INDENT: usize = 2;
/// Line width before long strings are folded when none is given.
pub const DEFAULT_YAML_LINE_WIDTH: usize = 80;

/// How YAML text is written. The defaults match js-yaml's `dump`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct YamlOptions {
    /// Spaces per indentation level, at least 1. Default 2.
    pub indent: usize,
    /// Sorts mapping keys. Default false: keys keep their order.
    pub sort_keys: bool,
    /// Preferred line width before long strings are folded, or `None` to never fold
    /// (TypeScript's `lineWidth: -1`). Default 80.
    pub line_width: Option<usize>,
}

impl Default for YamlOptions {
    fn default() -> Self {
        Self {
            indent: DEFAULT_YAML_INDENT,
            sort_keys: false,
            line_width: Some(DEFAULT_YAML_LINE_WIDTH),
        }
    }
}

/// Where a string is written, which decides how it may be quoted and indented.
#[derive(Clone, Copy)]
pub(super) struct ScalarLayout<'a> {
    pub text: &'a str,
    /// Nesting depth: 0 for the document root, 1 for the entries of the root collection.
    pub level: usize,
    pub is_key: bool,
    pub indent: usize,
    /// Preferred line width, or `None` to never fold.
    pub line_width: Option<usize>,
}

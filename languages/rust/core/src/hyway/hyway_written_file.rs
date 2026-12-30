/// A file a game's hyway files write.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayWrittenFile {
    /// Its path from the project's root.
    pub path: String,
    /// Its text.
    pub text: String,
}

use super::HywayLanguage;

/// Something a library exports.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayLibraryExport {
    /// The language of the library.
    pub language: HywayLanguage,
    /// The folder it is in, as every language's docs write it (`core/math/ramp`).
    pub folder: String,
    /// Its name.
    pub name: String,
}

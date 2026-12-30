//! The project's files and step text to values, with no assertions.

use std::fs;
use std::path::PathBuf;

use hyway_core::hyway::HywayLanguage;

const REPOSITORY: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../..");

/// The text of the project's file at `path`, from the project's root.
pub fn file_text(path: &str) -> String {
    let file = PathBuf::from(REPOSITORY).join(path);
    fs::read_to_string(&file).unwrap_or_else(|error| panic!("{}: {error}", file.display()))
}

/// A language from its canonical word.
pub fn parse_language(name: &str) -> HywayLanguage {
    match name {
        "typescript" => HywayLanguage::TypeScript,
        "rust" => HywayLanguage::Rust,
        other => panic!("unknown language: {other}"),
    }
}

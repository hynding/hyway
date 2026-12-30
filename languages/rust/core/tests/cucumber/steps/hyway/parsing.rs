//! The project's files and step text to values, with no assertions.

use std::fs;
use std::path::{Path, PathBuf};

use hyway_core::hyway::{HywayLanguage, HywaySources};

use crate::world::HywayState;

const REPOSITORY: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../..");
const LANGUAGES: [HywayLanguage; 2] = [HywayLanguage::TypeScript, HywayLanguage::Rust];

/// The text of the project's file at `path`, from the project's root.
pub fn file_text(path: &str) -> String {
    let file = PathBuf::from(REPOSITORY).join(path);
    fs::read_to_string(&file).unwrap_or_else(|error| panic!("{}: {error}", file.display()))
}

/// Every hyway file under `folder`, at any depth.
fn hyway_files(folder: &Path) -> Vec<PathBuf> {
    let entries = fs::read_dir(folder)
        .unwrap_or_else(|error| panic!("{}: {error}", folder.display()))
        .map(|entry| entry.expect("the folder can be read").path());
    entries
        .flat_map(|path| {
            if path.is_dir() {
                hyway_files(&path)
            } else {
                vec![path]
            }
        })
        .filter(|path| path.extension().is_some_and(|ending| ending == "hyway"))
        .collect()
}

/// The text of every hyway file under `folder`, at any depth, in the order of their paths.
pub fn hyway_texts(folder: &str) -> Vec<String> {
    let mut files = hyway_files(&PathBuf::from(REPOSITORY).join(folder));
    files.sort_by_key(|file| file.to_string_lossy().into_owned());
    files
        .iter()
        .map(|file| fs::read_to_string(file).expect("the file can be read"))
        .collect()
}

/// A language from its canonical word.
pub fn parse_language(name: &str) -> HywayLanguage {
    match name {
        "typescript" => HywayLanguage::TypeScript,
        "rust" => HywayLanguage::Rust,
        other => panic!("unknown language: {other}"),
    }
}

/// A language's map: the project's own, unless the scenario changed it.
pub fn map_text(state: &HywayState, language: HywayLanguage) -> String {
    let changed = state.changed_maps.get(&language).cloned();
    changed.unwrap_or_else(|| file_text(&format!("languages/hyway/maps/{}.yaml", language.name())))
}

/// The state as the sources a writer takes: the scenario's own topic, if it has one, comes first.
pub fn parse_sources(state: &HywayState) -> HywaySources {
    let topics = std::iter::once(&state.topic).chain(&state.topics);
    HywaySources {
        maps: LANGUAGES
            .map(|language| (language, map_text(state, language)))
            .into(),
        game: state.game.clone(),
        topics: topics.filter(|topic| !topic.is_empty()).cloned().collect(),
        wrappings: state.wrappings.clone(),
    }
}

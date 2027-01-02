//! Reads what a project's files say.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::{fs, io};

use hyway_core::hyway::{HywayError, HywayLanguage, HywaySources, HywayWrittenFile};

/// Where a project's wrappings are, from its root.
pub const WRAPPINGS: &str = "languages/hyway";
/// Where a project's games are, from its root.
pub const GAMES: &str = "games";
/// The file of a project's settings, which is in its root.
pub const SETTINGS: &str = "hyway.yaml";

const GAME_FILE: &str = "game.hyway";
const EXTENSION: &str = ".hyway";
const LANGUAGES: [HywayLanguage; 2] = [HywayLanguage::TypeScript, HywayLanguage::Rust];

/// An error that says `message`.
pub fn failure(message: impl Into<String>) -> HywayError {
    HywayError {
        message: message.into(),
    }
}

/// What reading or writing `path` gave, its error naming the path.
pub fn accessed<T>(path: &Path, result: io::Result<T>) -> Result<T, HywayError> {
    result.map_err(|error| failure(format!("{}: {error}", path.display())))
}

pub fn read_text(path: &Path) -> Result<String, HywayError> {
    accessed(path, fs::read_to_string(path))
}

/// The nearest folder, `folder` or one above it, that holds a `hyway.yaml`.
pub fn project_root(folder: &Path) -> Option<&Path> {
    let mut folders = folder.ancestors();
    folders.find(|folder| folder.join(SETTINGS).exists())
}

/// Every file under `folder`, at any depth; none when it is not there.
pub fn files_under(folder: &Path) -> Result<Vec<PathBuf>, HywayError> {
    let mut files = Vec::new();
    if !folder.exists() {
        return Ok(files);
    }
    for entry in accessed(folder, fs::read_dir(folder))? {
        let path = accessed(folder, entry)?.path();
        if path.is_dir() {
            files.extend(files_under(&path)?);
        } else {
            files.push(path);
        }
    }
    Ok(files)
}

/// The names of the hyway files under `folder`, at any depth and from it, in order; none when it is
/// not there.
pub fn hyway_file_names(folder: &Path) -> Result<Vec<String>, HywayError> {
    let files = files_under(folder)?.into_iter();
    let names = files.filter_map(|file| {
        let name = file.strip_prefix(folder).ok()?.to_str()?.to_owned();
        name.ends_with(EXTENSION).then_some(name)
    });
    let mut names: Vec<String> = names.collect();
    names.sort();
    Ok(names)
}

/// The hyway files in `folder` (`games/snake/hyway`) of the project at `root`, at any depth, with
/// their paths from the root.
pub fn read_files(root: &Path, folder: &str) -> Result<Vec<HywayWrittenFile>, HywayError> {
    let names = hyway_file_names(&root.join(folder))?.into_iter();
    let files = names.map(|name| {
        let path = format!("{folder}/{name}");
        let text = read_text(&root.join(&path))?;
        Ok(HywayWrittenFile { path, text })
    });
    files.collect()
}

/// The text of each of the files called `names` in `folder`.
pub fn read_texts(folder: &Path, names: &[String]) -> Result<Vec<String>, HywayError> {
    let texts = names.iter().map(|name| read_text(&folder.join(name)));
    texts.collect()
}

/// The text of each language's map in the project at `root`. Fails when one is not there.
pub fn read_maps(root: &Path) -> Result<BTreeMap<HywayLanguage, String>, HywayError> {
    let maps = LANGUAGES.map(|language| {
        let file = format!("{WRAPPINGS}/maps/{}.yaml", language.name());
        if !root.join(&file).exists() {
            return Err(failure(format!("no {file}")));
        }
        Ok((language, read_text(&root.join(file))?))
    });
    maps.into_iter().collect()
}

/// The names of the project's games that have hyway files, in order.
pub fn game_names(root: &Path) -> Result<Vec<String>, HywayError> {
    let folder = root.join(GAMES);
    let mut names = Vec::new();
    if !folder.exists() {
        return Ok(names);
    }
    for entry in accessed(&folder, fs::read_dir(&folder))? {
        let entry = accessed(&folder, entry)?;
        if entry.path().join("hyway").join(GAME_FILE).exists() {
            names.push(entry.file_name().to_string_lossy().into_owned());
        }
    }
    names.sort();
    Ok(names)
}

/// The hyway files the game in `folder` (`games/snake`) is written from: its `game.hyway`, the topics
/// beside it, and every wrapping and language map of the project at `root`. Fails when the game has
/// no `game.hyway` or a language has no map.
pub fn read_sources(root: &Path, folder: &str) -> Result<HywaySources, HywayError> {
    let game_file = format!("{folder}/hyway/{GAME_FILE}");
    if !root.join(&game_file).exists() {
        return Err(failure(format!("no {game_file}")));
    }
    let own = root.join(folder).join("hyway");
    let mut topics = hyway_file_names(&own)?;
    topics.retain(|name| name != GAME_FILE);
    let wrappings = root.join(WRAPPINGS);
    Ok(HywaySources {
        maps: read_maps(root)?,
        game: read_text(&root.join(game_file))?,
        topics: read_texts(&own, &topics)?,
        wrappings: read_texts(&wrappings, &hyway_file_names(&wrappings)?)?,
    })
}

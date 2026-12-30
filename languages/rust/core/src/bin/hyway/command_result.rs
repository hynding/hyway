use std::path::Path;

use hyway_core::hyway::{parsed_hyway_settings, HywayError};

use super::build_result::build_result;
use super::check_result::check_result;
use super::format_result::format_result;
use super::project::{game_names, project_root, read_text, GAMES, SETTINGS, WRAPPINGS};

const USAGE: &str = "usage: hyway build [--check] [game...]
       hyway format [--check] [game...]
       hyway check";
const CHECK: &str = "--check";
/// The commands that write files, or with `--check` say which ones differ.
const WRITING: [&str; 2] = ["build", FORMAT];
const FORMAT: &str = "format";

/// What a run of the command says, a line at a time, and whether it failed.
#[derive(Debug, Default)]
pub struct CommandResult {
    pub lines: Vec<String>,
    pub is_failed: bool,
}

/// Whether to write files or only to check them.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    Write,
    Check,
}

fn failed(line: impl Into<String>) -> CommandResult {
    CommandResult {
        lines: vec![line.into()],
        is_failed: true,
    }
}

/// The result, or a failure saying what is wrong with `subject`.
fn result_of(subject: &str, result: Result<CommandResult, HywayError>) -> CommandResult {
    result.unwrap_or_else(|error| failed(format!("{subject}: {error}")))
}

/// What a run in each of the folders says, one after the other; it fails when any of them did.
fn joined_result(
    folders: &[String],
    run: impl Fn(&str) -> Result<CommandResult, HywayError>,
) -> CommandResult {
    let mut joined = CommandResult::default();
    for folder in folders {
        let CommandResult { lines, is_failed } = result_of(folder, run(folder));
        joined.lines.extend(lines);
        joined.is_failed |= is_failed;
    }
    joined
}

/// The folders `command` writes in: those of the games named, or of every one of the project. With no
/// game named, `format` lays out the wrappings too.
fn written_folders(
    root: &Path,
    command: &str,
    names: Vec<String>,
) -> Result<Vec<String>, HywayError> {
    let is_format = command == FORMAT;
    let has_wrappings = is_format && names.is_empty() && root.join(WRAPPINGS).exists();
    let names = if names.is_empty() {
        game_names(root)?
    } else {
        names
    };
    let ending = if is_format { "/hyway" } else { "" };
    let games = names.iter().map(|name| format!("{GAMES}/{name}{ending}"));
    let wrappings = has_wrappings.then(|| WRAPPINGS.to_owned());
    Ok(wrappings.into_iter().chain(games).collect())
}

/// Builds the game in each of the folders, one after another, so that no more formatters run at once
/// than one game has files.
fn builds_result(root: &Path, folders: &[String], mode: Mode) -> CommandResult {
    let settings = read_text(&root.join(SETTINGS)).and_then(|text| parsed_hyway_settings(&text));
    match settings {
        Ok(settings) => joined_result(folders, |folder| {
            build_result((root, folder), &settings, mode)
        }),
        Err(error) => failed(format!("{SETTINGS}: {error}")),
    }
}

/// Runs the hyway command in `folder` with the words that follow its name: `build [--check]
/// [game...]` writes the files that each game's hyway files say, or with `--check` lists the ones
/// that differ and fails, for the games named or for every game of the project that has hyway files;
/// `format [--check] [game...]` lays out the hyway files themselves in the same way, the wrappings
/// too when no game is named; `check` lists where the wrappings part ways with the library exports
/// they name. The project is the nearest folder with a `hyway.yaml`.
pub fn command_result(words: &[String], folder: &Path) -> CommandResult {
    let Some((command, rest)) = words.split_first() else {
        return failed(USAGE);
    };
    let names = rest.iter().filter(|word| *word != CHECK).cloned();
    let names: Vec<String> = names.collect();
    let is_option = |name: &String| name.starts_with('-');
    let is_writing = WRITING.contains(&command.as_str()) && !names.iter().any(is_option);
    let is_check = command == "check" && rest.is_empty();
    if !is_writing && !is_check {
        return failed(USAGE);
    }
    let Some(root) = project_root(folder) else {
        return failed("no hyway.yaml in this folder or one above it");
    };
    if is_check {
        return result_of(WRAPPINGS, check_result(root));
    }
    let mode = if names.len() < rest.len() {
        Mode::Check
    } else {
        Mode::Write
    };
    match written_folders(root, command, names) {
        Ok(folders) if command == FORMAT => {
            joined_result(&folders, |folder| format_result(root, folder, mode))
        }
        Ok(folders) => builds_result(root, &folders, mode),
        Err(error) => failed(error.to_string()),
    }
}

use std::path::Path;

use hyway_core::hyway::{parsed_hyway_settings, HywayError};

use super::build_result::build_result;
use super::check_result::check_result;
use super::project::{game_names, project_root, read_text, GAMES, SETTINGS, WRAPPINGS};

const USAGE: &str = "usage: hyway build [--check] [game...]
       hyway format [--check] [game...]
       hyway check";
const CHECK: &str = "--check";
/// The commands that write files, or with `--check` say which ones differ.
const WRITING: [&str; 2] = ["build", "format"];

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

/// The games named, or every one of the project, one after another, so that no more formatters run at
/// once than one game has files.
fn builds_result(root: &Path, names: Vec<String>, mode: Mode) -> CommandResult {
    let settings = read_text(&root.join(SETTINGS)).and_then(|text| parsed_hyway_settings(&text));
    let settings = match settings {
        Ok(settings) => settings,
        Err(error) => return failed(format!("{SETTINGS}: {error}")),
    };
    let names = if names.is_empty() {
        game_names(root)
    } else {
        Ok(names)
    };
    let names = match names {
        Ok(names) => names,
        Err(error) => return failed(error.to_string()),
    };
    let mut joined = CommandResult::default();
    for name in names {
        let folder = format!("{GAMES}/{name}");
        let result = build_result((root, &folder), &settings, mode);
        let CommandResult { lines, is_failed } = result_of(&folder, result);
        joined.lines.extend(lines);
        joined.is_failed |= is_failed;
    }
    joined
}

/// Runs the hyway command in `folder` with the words that follow its name: `build [--check]
/// [game...]` writes the files that each game's hyway files say, or with `--check` lists the ones
/// that differ and fails, for the games named or for every game of the project that has hyway files;
/// `check` lists where the wrappings part ways with the library exports they name. The project is the
/// nearest folder with a `hyway.yaml`. `format` is the TypeScript toolchain's alone so far.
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
    if command == "format" {
        return failed("hyway's Rust toolchain cannot format yet: use npm run hyway -- format");
    }
    let mode = if names.len() < rest.len() {
        Mode::Check
    } else {
        Mode::Write
    };
    builds_result(root, names, mode)
}

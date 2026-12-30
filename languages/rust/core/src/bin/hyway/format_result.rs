use std::fs;
use std::path::Path;

use hyway_core::hyway::{formatted_hyway, formatted_hyway_game, HywayError, HywayWrittenFile};

use super::command_result::{CommandResult, Mode};
use super::project::{accessed, failure, hyway_file_names, read_text, WRAPPINGS};

fn read_files(root: &Path, folder: &str) -> Result<Vec<HywayWrittenFile>, HywayError> {
    let names = hyway_file_names(&root.join(folder))?.into_iter();
    let files = names.map(|name| {
        let path = format!("{folder}/{name}");
        let text = read_text(&root.join(&path))?;
        Ok(HywayWrittenFile { path, text })
    });
    files.collect()
}

/// Wrappings are each read alone; the files of a game are read together.
fn formatted_files(
    files: &[HywayWrittenFile],
    root: &Path,
    folder: &str,
) -> Result<Vec<HywayWrittenFile>, HywayError> {
    if folder == WRAPPINGS {
        let files = files.iter().map(|HywayWrittenFile { path, text }| {
            let text = formatted_hyway(text, path);
            let path = path.clone();
            HywayWrittenFile { path, text }
        });
        return Ok(files.collect());
    }
    let wrappings = read_files(root, WRAPPINGS)?.into_iter();
    let wrappings: Vec<String> = wrappings.map(|file| file.text).collect();
    formatted_hyway_game(files, &wrappings)
}

/// Lays out every hyway file in `folder` (`games/snake/hyway`) of the project at `root`: writes each
/// one that is not as `hyway format` writes it, or in the check mode lists those files and fails when
/// there are any. Errs when the folder is not there or a game's file cannot be read.
pub fn format_result(root: &Path, folder: &str, mode: Mode) -> Result<CommandResult, HywayError> {
    if !root.join(folder).exists() {
        return Err(failure("it is not there"));
    }
    let files = read_files(root, folder)?;
    let formatted = formatted_files(&files, root, folder)?;
    let pairs = files.iter().zip(&formatted);
    let changed = pairs.filter(|(file, formatted)| file != formatted);
    let changed: Vec<_> = changed.map(|(_, formatted)| formatted).collect();
    let count = format!("{} of {} files", changed.len(), files.len());
    let is_failed = mode == Mode::Check && !changed.is_empty();
    let mut lines = Vec::with_capacity(changed.len() + 1);
    for HywayWrittenFile { path, text } in changed {
        if mode == Mode::Write {
            let file = root.join(path);
            accessed(&file, fs::write(&file, text))?;
            lines.push(format!("wrote {path}"));
        } else {
            lines.push(format!("{path} is not as hyway format writes it"));
        }
    }
    lines.push(match mode {
        Mode::Write => format!("{folder}: {count} written"),
        Mode::Check if is_failed => format!("{folder}: {count} differ; run hyway format"),
        Mode::Check => format!("{folder}: {} files as formatted", files.len()),
    });
    Ok(CommandResult { lines, is_failed })
}

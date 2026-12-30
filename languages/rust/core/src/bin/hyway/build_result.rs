use std::path::Path;
use std::{fs, thread};

use hyway_core::hyway::{hyway_game_files, HywayError, HywaySettings, HywayWrittenFile};

use super::command_result::{CommandResult, Mode};
use super::laid_out_file::laid_out_file;
use super::project::{accessed, read_sources};

fn is_as_written(root: &Path, file: &HywayWrittenFile) -> bool {
    fs::read(root.join(&file.path)).is_ok_and(|text| text == file.text.as_bytes())
}

fn write_file(root: &Path, file: &HywayWrittenFile) -> Result<(), HywayError> {
    let path = root.join(&file.path);
    if let Some(folder) = path.parent() {
        accessed(folder, fs::create_dir_all(folder))?;
    }
    accessed(&path, fs::write(&path, &file.text))
}

/// The files as the project's formatters lay them out, all at once.
fn laid_out_files(
    files: Vec<HywayWrittenFile>,
    settings: &HywaySettings,
    root: &Path,
) -> Result<Vec<HywayWrittenFile>, HywayError> {
    thread::scope(|scope| {
        let runs = files.into_iter();
        let runs = runs.map(|file| scope.spawn(|| laid_out_file(file, settings, root)));
        let runs: Vec<_> = runs.collect();
        let files = runs.into_iter().map(|run| {
            run.join()
                .expect("laying out a file gives an error rather than panicking")
        });
        files.collect()
    })
}

/// Builds the game in `folder` (`games/snake`) of the project at `root`: writes each file that is not
/// as its hyway files say, or in the check mode lists those files and fails when there are any.
/// Nothing is written until every file has been laid out. Errs for a game that is not there,
/// whatever its hyway files cannot be written for and a formatter that fails.
pub fn build_result(
    (root, folder): (&Path, &str),
    settings: &HywaySettings,
    mode: Mode,
) -> Result<CommandResult, HywayError> {
    let written = hyway_game_files(&read_sources(root, folder)?, folder)?;
    let files = laid_out_files(written, settings, root)?;
    let changed = files.iter().filter(|file| !is_as_written(root, file));
    let changed: Vec<_> = changed.collect();
    let count = format!("{} of {} files", changed.len(), files.len());
    let paths = changed.iter().map(|file| &file.path);
    let mut lines: Vec<String> = match mode {
        Mode::Write => paths.map(|path| format!("wrote {path}")).collect(),
        Mode::Check => paths
            .map(|path| format!("{path} is not as {folder}/hyway writes it"))
            .collect(),
    };
    let is_failed = mode == Mode::Check && !changed.is_empty();
    lines.push(match mode {
        Mode::Write => format!("{folder}: {count} written"),
        Mode::Check if is_failed => format!("{folder}: {count} differ; run hyway build"),
        Mode::Check => format!("{folder}: {} files as written", files.len()),
    });
    if mode == Mode::Write {
        for file in changed {
            write_file(root, file)?;
        }
    }
    Ok(CommandResult { lines, is_failed })
}

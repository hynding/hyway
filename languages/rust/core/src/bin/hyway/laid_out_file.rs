use std::io::{self, Write};
use std::path::Path;
use std::process::{Command, Output, Stdio};
use std::thread;

use hyway_core::hyway::{HywayError, HywaySettings, HywayWrittenFile};

use super::project::failure;

const FILE_MARK: &str = "{file}";

/// What the program gives back for the text, run in the folder `root` with no shell.
fn program_output(words: &[String], text: &str, root: &Path) -> io::Result<Output> {
    let (program, inputs) = words.split_first().ok_or(io::ErrorKind::NotFound)?;
    let mut child = Command::new(program)
        .args(inputs)
        .current_dir(root)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()?;
    let input = child.stdin.take();
    // The text is handed over beside the reading, so that neither side waits for the other. A
    // formatter that ends before it has read everything closes its input; how it ended says why.
    thread::scope(|scope| {
        scope.spawn(|| input.map(|mut input| input.write_all(text.as_bytes())));
        child.wait_with_output()
    })
}

/// Why a program could not be started, or what it gave could not be read.
fn start_problem(words: &[String], error: &io::Error) -> String {
    let program = words.first().map_or("", String::as_str);
    if error.kind() == io::ErrorKind::NotFound {
        format!("spawn {program} ENOENT")
    } else {
        format!("spawn {program}: {error}")
    }
}

/// What the program printed, or why it failed, in its own words where it has any.
fn printed_text(output: Output) -> Result<String, String> {
    if output.status.success() {
        return String::from_utf8(output.stdout).map_err(|error| error.to_string());
    }
    let complaint = String::from_utf8_lossy(&output.stderr).trim().to_owned();
    Err(if complaint.is_empty() {
        output.status.to_string()
    } else {
        complaint
    })
}

/// A written-out file as the project's formatter for its ending lays it out, or as it is when
/// `settings` name none. Fails with the formatter's own words when it does or cannot be started.
pub fn laid_out_file(
    file: HywayWrittenFile,
    settings: &HywaySettings,
    root: &Path,
) -> Result<HywayWrittenFile, HywayError> {
    let HywayWrittenFile { path, text } = file;
    let ending = Path::new(&path).extension();
    let ending = ending.and_then(|ending| ending.to_str()).unwrap_or("");
    let Some(command) = settings.formatters.get(ending) else {
        return Ok(HywayWrittenFile { path, text });
    };
    let words = command.split(' ');
    let words: Vec<String> = words
        .map(|word| word.replacen(FILE_MARK, &path, 1))
        .collect();
    let output = program_output(&words, &text, root);
    let printed = output
        .map_err(|error| start_problem(&words, &error))
        .and_then(printed_text);
    match printed {
        Ok(text) => Ok(HywayWrittenFile { path, text }),
        Err(reason) => Err(failure(format!(
            "cannot lay out {path} with \"{command}\": {reason}"
        ))),
    }
}

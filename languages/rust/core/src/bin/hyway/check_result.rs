use std::path::Path;

use hyway_core::hyway::{hyway_unwrapped_problems, hyway_wrapping_problems, HywayError};

use super::command_result::CommandResult;
use super::export_source::export_source;
use super::library_exports::library_exports;
use super::project::{hyway_file_names, read_maps, read_text, read_texts, WRAPPINGS};

const UNWRAPPED: &str = "unwrapped.yaml";
/// What a project without that file leaves out, as YAML.
const NOTHING_LEFT_OUT: &str = "{}";

/// Checks every wrapping of the project at `root` against the library exports it names: a line for
/// each place where the two part ways and for each export that has neither a wrapping nor a reason in
/// `unwrapped.yaml`, then how many wrappings match. The command fails when there is any such line.
/// Errs for a language's map that is not there or that hyway cannot use, and for a map or fields that
/// are not YAML.
pub fn check_result(root: &Path) -> Result<CommandResult, HywayError> {
    let folder = root.join(WRAPPINGS);
    let names = hyway_file_names(&folder)?;
    let wrappings = read_texts(&folder, &names)?;
    let find_source =
        |language, module: &str, name: &str| export_source(root, language, (module, name));
    let problems = hyway_wrapping_problems(&wrappings, &read_maps(root)?, find_source)?;
    let mut lines = Vec::new();
    for (name, found) in names.iter().zip(&problems) {
        let found = found.iter();
        lines.extend(found.map(|problem| format!("{WRAPPINGS}/{name}: {problem}")));
    }
    let unwrapped = folder.join(UNWRAPPED);
    let unwrapped = if unwrapped.exists() {
        read_text(&unwrapped)?
    } else {
        NOTHING_LEFT_OUT.to_owned()
    };
    let unwrapped = hyway_unwrapped_problems(&wrappings, &unwrapped, &library_exports(root))?;
    let unwrapped = unwrapped.into_iter();
    lines.extend(unwrapped.map(|problem| format!("{WRAPPINGS}/{UNWRAPPED}: {problem}")));
    let is_failed = !lines.is_empty();
    let matching = problems.iter().filter(|found| found.is_empty()).count();
    let count = names.len();
    lines.push(format!(
        "{WRAPPINGS}: {matching} of {count} wrappings match their exports"
    ));
    Ok(CommandResult { lines, is_failed })
}

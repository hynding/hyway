use std::collections::BTreeSet;

use super::{parsed_hyway, HywayError, HywayLibraryExport};
use crate::data_formats::json::JsonValue;
use crate::data_formats::yaml::parsed_yaml;

fn path(exported: &HywayLibraryExport) -> String {
    format!("{}/{}", exported.folder, exported.name)
}

/// Whether `place` is the export itself or a folder it is in.
fn is_at(place: &str, exported: &HywayLibraryExport) -> bool {
    let path = path(exported);
    let rest = path.strip_prefix(place);
    rest.is_some_and(|rest| rest.is_empty() || rest.starts_with('/'))
}

/// The exports that the wrappings name on any line, each as its language and its name.
fn wrapped_names(wrappings: &[String]) -> Result<BTreeSet<(String, String)>, HywayError> {
    let mut names = BTreeSet::new();
    for text in wrappings {
        let items = parsed_hyway(text)?.items.into_iter();
        for (language, export) in items.flat_map(|item| item.wraps) {
            let also = export.also_imported.into_iter().map(|also| also.name);
            let own = std::iter::once(export.name).chain(export.equal_by);
            names.extend(own.chain(also).map(|name| (language.clone(), name)));
        }
    }
    Ok(names)
}

/// The reason for each place left out.
fn reasons(unwrapped: &str) -> Result<Vec<(String, JsonValue)>, HywayError> {
    match parsed_yaml(unwrapped)? {
        JsonValue::Null => Ok(Vec::new()),
        JsonValue::Object(reasons) => Ok(reasons),
        _ => Err(HywayError::new(
            "the exports left out must be a map of reasons",
        )),
    }
}

/// What is wrong between the libraries' `exports`, the `wrappings` (the texts of all a project has)
/// and `unwrapped`, the YAML that gives the reason for each export or folder left out: an export
/// with neither a wrapping nor a reason, and an entry that says no reason or leaves nothing out.
///
/// # Errors
/// A `HywayError` when `unwrapped` is not YAML or no map, and for a wrapping whose fields are not
/// YAML.
pub fn hyway_unwrapped_problems(
    wrappings: &[String],
    unwrapped: &str,
    exports: &[HywayLibraryExport],
) -> Result<Vec<String>, HywayError> {
    let wrapped = wrapped_names(wrappings)?;
    let reasons = reasons(unwrapped)?;
    let is_left = |exported: &&HywayLibraryExport| {
        let language = exported.language.name().to_owned();
        !wrapped.contains(&(language, exported.name.clone()))
    };
    let left: Vec<_> = exports.iter().filter(is_left).collect();
    let is_missing = |exported: &&&HywayLibraryExport| {
        let mut places = reasons.iter();
        !places.any(|(place, _)| is_at(place, exported))
    };
    let missing = left.iter().filter(is_missing).map(|exported| {
        let (path, language) = (path(exported), exported.language.name());
        format!("{path} in {language} has no wrapping and no reason")
    });
    let is_said =
        |reason: &JsonValue| matches!(reason, JsonValue::String(text) if !text.is_empty());
    let unsaid = reasons.iter().filter(|(_, reason)| !is_said(reason));
    let unsaid = unsaid.map(|(place, _)| format!("{place} is left out with no reason"));
    let is_needless = |place: &str| !left.iter().any(|exported| is_at(place, exported));
    let needless = reasons.iter().filter(|(place, _)| is_needless(place));
    let needless = needless.map(|(place, _)| {
        format!("{place} leaves out nothing: it is wrapped, or no library exports it")
    });
    Ok(missing.chain(unsaid).chain(needless).collect())
}

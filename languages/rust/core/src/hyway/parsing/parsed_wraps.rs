use std::collections::BTreeMap;

use super::captures::{captures, Part};
use crate::hyway::{HywayExport, HywayImport};
use Part::{Every, Is, Longest, LongestWithout};

const LANGUAGE: Part = Every(|c| c.is_ascii_alphanumeric() || c == '_');
const SOLID: Part = Every(|c| !c.is_whitespace());

/// Reads a line that starts what is said of a language's export: `In language, export from
/// module`; `In language, written as type`, for a type with nothing to import; or `In language,
/// called as code`, for what the language's own syntax does.
fn started_export(line: &str) -> Option<(String, HywayExport)> {
    if let Some([language, name, module]) = captures(
        &[Is("In "), LANGUAGE, Is(", "), SOLID, Is(" from "), SOLID],
        line,
    ) {
        let export = HywayExport {
            name: name.to_owned(),
            module: module.to_owned(),
            ..HywayExport::default()
        };
        return Some((language.to_owned(), export));
    }
    let [language, said] = captures(&[Is("In "), LANGUAGE, Is(", "), Longest], line)?;
    let mut export = HywayExport::default();
    if let Some([written_as]) = captures(&[Is("written as "), Longest], said) {
        export.written_as = Some(written_as.to_owned());
    } else if let Some([called_as]) = captures(&[Is("called as "), Longest], said) {
        export.called_as = Some(called_as.to_owned());
    } else {
        return None;
    }
    Some((language.to_owned(), export))
}

/// Reads `In language, equal by export from module` as the language and the export.
fn equality(line: &str) -> Option<[&str; 2]> {
    let pattern = [
        Is("In "),
        LANGUAGE,
        Is(", equal by "),
        SOLID,
        Is(" from "),
        SOLID,
    ];
    captures(&pattern, line).map(|[language, name, _]| [language, name])
}

/// Reads a line that goes on about the export named last: `called as`, `providing`, `taking`,
/// `written as` and `also importing`. A `because` line says nothing code needs.
fn read_detail(export: &mut HywayExport, line: &str) {
    if let Some([code]) = captures(&[Is("called as "), Longest], line) {
        export.called_as = Some(code.to_owned());
    } else if let Some([type_name]) = captures(&[Is("providing "), Longest], line) {
        export.provides = Some(type_name.to_owned());
    } else if let Some([type_name]) = captures(&[Is("written as "), Longest], line) {
        export.written_as = Some(type_name.to_owned());
    } else if let Some([input, type_name]) = captures(
        &[Is("taking _"), LongestWithout("_"), Is("_ as "), Longest],
        line,
    ) {
        export.taking.insert(input.to_owned(), type_name.to_owned());
    } else if let Some([name, module]) =
        captures(&[Is("also importing "), SOLID, Is(" from "), SOLID], line)
    {
        export.also_imported.push(HywayImport {
            name: name.to_owned(),
            module: module.to_owned(),
        });
    }
}

/// Reads the lines under `Wraps`: one export per language, with what its lines say of it.
pub fn parsed_wraps(lines: &[&str]) -> BTreeMap<String, HywayExport> {
    let mut wraps: BTreeMap<String, HywayExport> = BTreeMap::new();
    let mut latest = String::new();
    for line in lines.iter().map(|line| line.trim()) {
        if let Some((language, export)) = started_export(line) {
            latest.clone_from(&language);
            wraps.insert(language, export);
        } else if let Some([language, name]) = equality(line) {
            if let Some(export) = wraps.get_mut(language) {
                export.equal_by = Some(name.to_owned());
            }
        } else if let Some(export) = wraps.get_mut(&latest) {
            read_detail(export, line);
        }
    }
    wraps
}

use std::collections::BTreeMap;

use super::checking::{
    declared_code, function_problems, type_problems, CheckedLanguage, Dialect, RustDialect,
    TypeScriptDialect, WrappedFunction,
};
use super::maps::hyway_map;
use super::named_words::is_word;
use super::{parsed_hyway, HywayError, HywayExport, HywayItem, HywayLanguage};

const FUNCTION_KINDS: [&str; 2] = ["%", "?"];
/// What a line that stands in a block starts with.
const BLOCK_INDENT: &str = "    ";
const NOTHING_WRAPPED: &str =
    "it wraps no export: no line says \"In <language>, <export> from <module>\"";

/// Whether the line, without its indentation, starts as a language's own.
fn is_language_line(line: &str) -> bool {
    let said = line.strip_prefix("In ").unwrap_or("");
    let named = said.trim_start_matches(is_word);
    ["typescript", "rust"].contains(&&said[..said.len() - named.len()])
}

/// Whether the line says something of its language that the reader knows.
fn is_known_line(line: &str) -> bool {
    let Some((_, said)) = line.split_once(", ") else {
        return false;
    };
    let mut own_words = ["written as ", "called as "].iter();
    if own_words.any(|start| said.starts_with(start)) {
        return true;
    }
    let named = said.strip_prefix("equal by ").unwrap_or(said);
    let words: Vec<&str> = named.split_whitespace().collect();
    matches!(words.as_slice(), [_, "from", _])
}

/// The lines that start as a language's own, but say nothing the reader knows; it passes over them.
fn unread_lines(text: &str) -> impl Iterator<Item = &str> {
    let lines = text.lines().filter(|line| line.starts_with(BLOCK_INDENT));
    lines
        .map(str::trim)
        .filter(|line| is_language_line(line) && !is_known_line(line))
}

/// Every export a wrapping names, with its module: its own, the one that compares two values and
/// what its call names beside it.
fn named_exports(export: &HywayExport) -> impl Iterator<Item = (&str, &str)> {
    let module = export.module.as_str();
    let own = [Some(&export.name), export.equal_by.as_ref()];
    let own = own.into_iter().flatten().map(move |name| (name, module));
    let also = export.also_imported.iter();
    let also = also.map(|also| (&also.name, also.module.as_str()));
    own.chain(also)
        .map(|(name, module)| (name.as_str(), module))
        .filter(|(name, _)| !name.is_empty())
}

/// Gives the source of the file that declares a name in a library's module, by the language, the
/// module and the name; `None` when the module does not export it.
type FindSource<'f> = &'f dyn Fn(HywayLanguage, &str, &str) -> Option<String>;

/// What is wrong with how the item wraps an export of the checked language.
fn language_problems(
    item: &HywayItem,
    checked: &CheckedLanguage,
    find_source: FindSource,
) -> Vec<String> {
    let language = checked.language;
    let Some(wrapped) = item.wraps.get(language.name()) else {
        return Vec::new();
    };
    let HywayExport { name, module, .. } = wrapped;
    let is_missing = |(name, module): &(&str, &str)| find_source(language, module, name).is_none();
    let missing = named_exports(wrapped).filter(is_missing);
    let mut problems: Vec<String> = missing
        .map(|(name, module)| format!("{module} has no {name}"))
        .collect();
    // What the language's own words say (`() => number`) has nothing to look up.
    let source = if name.is_empty() {
        None
    } else {
        find_source(language, module, name)
    };
    let Some(source) = source else {
        return problems;
    };
    let code = declared_code(&source);
    if FUNCTION_KINDS.contains(&item.kind.as_str()) {
        let subject = WrappedFunction {
            item,
            wrapped,
            checked,
        };
        problems.extend(function_problems(&subject, &code));
    } else {
        problems.extend(type_problems((item, wrapped), checked, &code));
    }
    problems
}

/// What is wrong with one wrapping: the lines hyway cannot read, no export at all, and where its
/// `items` part ways with what they wrap.
fn file_problems(
    (text, items): (&str, &[HywayItem]),
    languages: &[CheckedLanguage],
    find_source: FindSource,
) -> Vec<String> {
    let unread = unread_lines(text).map(|line| format!("hyway cannot read \"{line}\""));
    let mut problems: Vec<String> = unread.collect();
    if problems.is_empty() && items.iter().any(|item| item.wraps.is_empty()) {
        problems.push(NOTHING_WRAPPED.to_owned());
    }
    for item in items {
        for checked in languages {
            let found = language_problems(item, checked, find_source).into_iter();
            let language = checked.language.name();
            problems.extend(found.map(|problem| format!("{language}: {problem}")));
        }
    }
    problems
}

/// Where each of the `wrappings`, the texts of all a project has, parts ways with the library exports
/// it names: a list of sentences per wrapping, in the same order, each headed by its language. Says
/// of an export that it is not there, that its inputs have another number, name, order or type, that
/// its call leaves out a borrow, and that it gives something else or holds other fields or words. It
/// reads declarations and does not compile them, so what a `called as` line does beyond handing over
/// the inputs is not checked. `maps` are the texts of the languages' maps, and `find_source` gives
/// the source of the file that declares a name in a library's module, by the language, the module
/// and the name, or `None` when the module does not export it.
///
/// # Errors
/// A `HywayError` for a map hyway cannot use, and for a map or fields that are not YAML.
pub fn hyway_wrapping_problems(
    wrappings: &[String],
    maps: &BTreeMap<HywayLanguage, String>,
    find_source: impl Fn(HywayLanguage, &str, &str) -> Option<String>,
) -> Result<Vec<Vec<String>>, HywayError> {
    let files = wrappings.iter().map(|text| Ok(parsed_hyway(text)?.items));
    let files = files.collect::<Result<Vec<_>, HywayError>>()?;
    let items = files.iter().flatten();
    let items = items.map(|item| (item.phrase.as_str(), item)).collect();
    let dialects: [(HywayLanguage, &'static dyn Dialect); 2] = [
        (HywayLanguage::TypeScript, &TypeScriptDialect),
        (HywayLanguage::Rust, &RustDialect),
    ];
    let languages = dialects.into_iter().map(|(language, dialect)| {
        let text = maps.get(&language).map_or("", String::as_str);
        Ok(CheckedLanguage {
            language,
            map: hyway_map(text, language)?,
            dialect,
            items: &items,
        })
    });
    let languages = languages.collect::<Result<Vec<_>, HywayError>>()?;
    let problems = wrappings.iter().zip(&files);
    let problems =
        problems.map(|(text, items)| file_problems((text, items), &languages, &find_source));
    Ok(problems.collect())
}

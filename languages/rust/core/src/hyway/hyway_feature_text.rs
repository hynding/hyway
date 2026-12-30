use super::{parsed_hyway, HywayError, HywayLanguage};

const INDENT: &str = "    ";

fn indented(line: &str) -> String {
    if line.is_empty() {
        String::new()
    } else {
        format!("{INDENT}{line}")
    }
}

fn indented_lines<'a>(lines: impl Iterator<Item = &'a str>) -> String {
    lines.map(indented).collect::<Vec<_>>().join("\n")
}

/// The feature file a hyway topic file writes: a tag per language, the title as the feature's
/// name, the description, then the file's scenario blocks as they stand.
///
/// # Errors
/// A `HywayError` for a text that `parsed_hyway` cannot read.
pub fn hyway_feature_text(text: &str, languages: &[HywayLanguage]) -> Result<String, HywayError> {
    let file = parsed_hyway(text)?;
    let tags: Vec<String> = languages.iter().map(|l| format!("@{}", l.name())).collect();
    let mut heading = vec![tags.join(" "), format!("Feature: {}", file.title)];
    heading.extend(file.description.iter().map(|line| indented(line)));
    let scenarios = file.scenarios.iter().map(|s| indented_lines(s.split('\n')));
    let parts: Vec<String> = std::iter::once(heading.join("\n"))
        .chain(scenarios)
        .collect();
    Ok(format!("{}\n", parts.join("\n\n")))
}

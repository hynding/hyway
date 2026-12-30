use super::MAX_LINE_LENGTH;

/// A description as a TypeScript doc comment, each line after `indent`: nothing for no
/// description, one line when it is one line that fits, and a block otherwise.
pub fn doc_lines(description: &[String], indent: &str) -> Vec<String> {
    if description.is_empty() {
        return Vec::new();
    }
    if let [line] = description {
        let short = format!("{indent}/** {line} */");
        if short.encode_utf16().count() <= MAX_LINE_LENGTH {
            return vec![short];
        }
    }
    let mut lines = vec![format!("{indent}/**")];
    lines.extend(description.iter().map(|text| format!("{indent} * {text}")));
    lines.push(format!("{indent} */"));
    lines
}

const BLOCK_INDENT: &str = "    ";
const HEADING: &str = "## ";
const STEPS: &str = "## Steps";
/// The words that stand before a name that a sentence gives a value.
const NAMING: [&str; 5] = ["let", "each", "those", "any", "every"];
const RULE: &str = "where ";
const MARK: char = '_';

/// Whether `text`, which stands before a name, ends with a word that gives the name a value.
fn is_naming(text: &str) -> bool {
    let Some(said) = text.strip_suffix(' ') else {
        return false;
    };
    let word = said.rsplit([' ', '(']).next().unwrap_or(said);
    NAMING.contains(&word)
}

/// The names a line under `heading` gives a value: what stands between two marks, after one of the
/// words that name a value or anywhere in a rule.
fn line_names<'l>(line: &'l str, heading: &str) -> Vec<&'l str> {
    let parts: Vec<&str> = line.split(MARK).collect();
    // Under a step, `where _name_ is ...` gives a placeholder's type.
    let is_rule = heading != STEPS && line.trim_start().starts_with(RULE);
    // What comes after the last mark is not between two of them.
    let between = (1..parts.len() - 1).step_by(2);
    let names = between.filter(|index| is_rule || is_naming(parts[index - 1]));
    names.map(|index| parts[index]).collect()
}

/// The names the sentences of a hyway file give a value, by a `let`, an `each`, a search or a rule,
/// each with the index of its line. An input is none, since a `Where` line says it, and neither is a
/// placeholder.
pub fn naming_words(text: &str) -> Vec<(&str, usize)> {
    let mut heading = "";
    let mut words = Vec::new();
    for (index, line) in text.lines().enumerate() {
        if line.starts_with(HEADING) {
            heading = line.trim();
        }
        if line.starts_with(BLOCK_INDENT) {
            let names = line_names(line, heading).into_iter();
            words.extend(names.map(|name| (name, index)));
        }
    }
    words
}

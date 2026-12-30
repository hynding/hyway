use super::is_mentioned;
use crate::hyway::writing::Written;

/// The lines of an entry, made only when asked for.
type Lines<'e> = Box<dyn Fn() -> Written<Vec<String>> + 'e>;

/// One function a parsing module may hold, with what it needs above it. A module holds an entry
/// only when the steps name it, and one that cannot be written fails only then.
pub struct ParsingEntry<'e> {
    /// What step code calls the function.
    pub name: String,
    lines: Lines<'e>,
}

impl<'e> ParsingEntry<'e> {
    pub fn new(name: String, lines: impl Fn() -> Written<Vec<String>> + 'e) -> Self {
        Self {
            name,
            lines: Box::new(lines),
        }
    }

    /// An entry whose lines are the same for every game.
    pub fn fixed(name: String, lines: &'e [&str]) -> Self {
        Self::new(name, || {
            Ok(lines.iter().map(|line| (*line).to_owned()).collect())
        })
    }

    fn text(&self) -> Written {
        Ok((self.lines)()?.join("\n"))
    }
}

/// The entries that step `code` names, and those that one of them names in turn, as code: in the
/// order given, with an empty line between each.
pub fn used_code(entries: &[ParsingEntry], code: &str) -> Written {
    let mut texts = Vec::with_capacity(entries.len());
    let mut whole = code.to_owned();
    for entry in entries {
        let named = is_mentioned(code, &entry.name).then(|| entry.text());
        let named = named.transpose()?;
        if let Some(text) = &named {
            whole.push('\n');
            whole.push_str(text);
        }
        texts.push(named);
    }
    let used: Written<Vec<String>> = entries
        .iter()
        .zip(texts)
        .filter_map(|(entry, text)| match text {
            Some(text) => Some(Ok(text)),
            None => is_mentioned(&whole, &entry.name).then(|| entry.text()),
        })
        .collect();
    Ok(used?.join("\n\n"))
}

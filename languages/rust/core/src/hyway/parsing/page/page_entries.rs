use crate::hyway::HywayError;

/// One `key: value` of a page's blocks.
#[derive(Debug, Clone, Default)]
pub struct PageEntry<'t> {
    pub key: &'t str,
    /// What stands after the colon, "" for nothing.
    pub value: &'t str,
    /// The lines indented under it, without the indent they share.
    pub inner: Vec<&'t str>,
}

/// What says that a line of a page's blocks is none of those it may have.
pub fn page_refusal(line: &str) -> HywayError {
    HywayError::new(format!("hyway cannot read \"{line}\" in a page"))
}

/// Reads `key: value`, or `key:` with what is said under it.
fn entry(line: &str) -> Option<PageEntry<'_>> {
    let (key, rest) = line.split_once(':')?;
    let value = rest.trim_start_matches(' ');
    let is_parted = rest.is_empty() || (value.len() < rest.len() && !value.is_empty());
    (is_parted && !key.is_empty()).then(|| PageEntry {
        key,
        value,
        inner: Vec::new(),
    })
}

fn indent(line: &str) -> usize {
    line.len() - line.trim_start().len()
}

/// Lines without the indent they all have.
fn outdented<'t>(lines: &[&'t str]) -> Vec<&'t str> {
    let shared = lines.iter().map(|line| indent(line)).min().unwrap_or(0);
    lines.iter().map(|line| line[shared..].trim_end()).collect()
}

/// The lines that are not indented as entries, each with the lines indented under it. Refuses one
/// that is no entry.
pub fn page_entries<'t>(lines: &[&'t str]) -> Result<Vec<PageEntry<'t>>, HywayError> {
    let mut entries: Vec<PageEntry> = Vec::new();
    for line in lines {
        if indent(line) == 0 {
            entries.push(entry(line).ok_or_else(|| page_refusal(line))?);
        } else {
            let latest = entries.last_mut();
            let latest = latest.ok_or_else(|| page_refusal(line.trim()))?;
            latest.inner.push(line);
        }
    }
    for entry in &mut entries {
        entry.inner = outdented(&entry.inner);
    }
    Ok(entries)
}

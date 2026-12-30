/// A stretch of a line, in its quotes or outside any.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TextStretch<'t> {
    Quoted(&'t str),
    Plain(&'t str),
}

/// The line in parts: each text in quotes, with them, and what stands between. A quote that nothing
/// closes is plain.
pub fn quoted_parts(line: &str) -> Vec<TextStretch<'_>> {
    let mut parts = Vec::new();
    let mut rest = line;
    while let Some(start) = rest.find('"') {
        let Some(length) = rest[start + 1..].find('"') else {
            break;
        };
        let end = start + length + 2;
        parts.push(TextStretch::Plain(&rest[..start]));
        parts.push(TextStretch::Quoted(&rest[start..end]));
        rest = &rest[end..];
    }
    parts.push(TextStretch::Plain(rest));
    parts
}

use super::{kind_symbol, HywayPlace};

/// The version of the format this hyway knows.
const VERSION: &str = "1";
const COMMENT: char = '#';

/// What a line of front matter says of `key`, without its comment; `None` when it is another line.
fn said<'t>(line: &'t str, key: &str) -> Option<&'t str> {
    let value = line.strip_prefix(key)?.strip_prefix(':')?;
    let value = value.split(COMMENT).next().unwrap_or(value);
    Some(value.trim_matches(' '))
}

/// Whether front matter says the file is written in a version of the format this hyway does not know.
pub fn is_other_version(front_matter: Option<&str>) -> bool {
    let mut lines = front_matter.unwrap_or("").lines();
    lines.any(|line| said(line, "hyway").is_some_and(|version| version != VERSION))
}

/// Front matter without the lines that say what the project or the file's place says already, `None`
/// when nothing is left, and the kind of export it gave a wrapping, which belongs in the wrapping's
/// title.
pub fn formatted_front_matter(
    front_matter: Option<&str>,
    place: HywayPlace,
) -> (Option<String>, Option<&str>) {
    let lines = || front_matter.unwrap_or("").split('\n');
    let mut kinds = lines().filter_map(|line| said(line, "kind"));
    let kind = kinds
        .find(|kind| kind_symbol(kind).is_some())
        .filter(|_| place == HywayPlace::Wrapping);
    let is_kept = |line: &&str| {
        let is_version = said(line, "hyway") == Some(VERSION);
        let is_known = said(line, "kind")
            .is_some_and(|said| said == place.name() || kind.is_some_and(|kind| kind == said));
        !line.trim().is_empty() && !is_version && !is_known
    };
    let kept: Vec<&str> = lines().filter(is_kept).collect();
    let front_matter = (!kept.is_empty()).then(|| kept.join("\n"));
    (front_matter, kind)
}

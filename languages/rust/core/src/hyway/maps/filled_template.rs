/// The parts of `template`: its `{name}`s, each as `Err` of the name, and as `Ok` what stands
/// between them.
fn parts(template: &str) -> Vec<Result<&str, &str>> {
    let mut parts = Vec::new();
    let mut rest = template;
    while let Some((before, after)) = rest.split_once('{') {
        let name = after.split_once('}').filter(|(name, _)| {
            !name.is_empty() && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
        });
        if let Some((name, end)) = name {
            parts.extend([Ok(before), Err(name)]);
            rest = end;
        } else {
            parts.push(Ok(&rest[..=before.len()]));
            rest = after;
        }
    }
    parts.push(Ok(rest));
    parts
}

/// The names `template` holds in braces.
pub fn placeholders(template: &str) -> Vec<&str> {
    parts(template)
        .into_iter()
        .filter_map(Result::err)
        .collect()
}

/// What a map writes for a key, with each `{name}` replaced by the code of that name. Code that
/// holds such a mark itself (`{b}`) is left as it is.
pub fn filled_template(template: &str, codes: &[(&str, &str)]) -> String {
    parts(template)
        .into_iter()
        .map(|part| match part {
            Ok(words) => words.to_owned(),
            Err(name) => codes
                .iter()
                .find(|(code_name, _)| *code_name == name)
                .map_or_else(|| format!("{{{name}}}"), |(_, code)| (*code).to_owned()),
        })
        .collect()
}

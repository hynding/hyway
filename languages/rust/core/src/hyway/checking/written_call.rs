use super::top_level_parts;
use crate::hyway::named_words::is_word;
use crate::hyway::HywayExport;

/// One input a call hands over.
#[derive(Debug)]
pub struct WrittenInput {
    pub name: String,
    pub is_borrowed: bool,
}

/// How a wrapping calls its export: by which name, and with which of its inputs.
#[derive(Debug)]
pub struct WrittenCall {
    pub path: String,
    pub inputs: Vec<WrittenInput>,
}

/// An input as a call hands it over: `_items_`, or `&_items_`.
fn written_input(part: &str) -> Option<WrittenInput> {
    let whole = part.strip_prefix('&').unwrap_or(part);
    let name = whole.strip_prefix('_')?.strip_suffix('_')?;
    let is_name = !name.is_empty() && !name.contains('_');
    is_name.then(|| WrittenInput {
        name: name.to_owned(),
        is_borrowed: whole.len() < part.len(),
    })
}

/// The call that a wrapping's `called as` line writes, or the one its export gets without such a
/// line: its name with the wrapping's `inputs` in order. `None` for a line that does more than hand
/// the inputs over, whose call only the compiler can judge.
pub fn written_call<'i>(
    export: &HywayExport,
    inputs: impl Iterator<Item = &'i str>,
) -> Option<WrittenCall> {
    let Some(called_as) = &export.called_as else {
        let inputs = inputs.map(|name| WrittenInput {
            name: name.to_owned(),
            is_borrowed: false,
        });
        return Some(WrittenCall {
            path: export.name.clone(),
            inputs: inputs.collect(),
        });
    };
    let (path, handed) = called_as.strip_suffix(')')?.split_once('(')?;
    if path.is_empty() || !path.chars().all(|c| is_word(c) || c == ':') {
        return None;
    }
    let parts = top_level_parts(handed, ",").into_iter();
    let inputs = parts.filter(|part| !part.is_empty()).map(written_input);
    Some(WrittenCall {
        path: path.to_owned(),
        inputs: inputs.collect::<Option<_>>()?,
    })
}

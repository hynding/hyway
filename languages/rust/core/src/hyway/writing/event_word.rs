use super::{found, refusal, Written};
use crate::hyway::{HywayField, HywayItem, HywayPair};

/// What the game's `events` say of the one called `event`. Fails for one they do not have.
pub fn event_word<'e>(events: Option<&'e HywayItem>, event: &str) -> Written<&'e HywayField> {
    let mut words = events.into_iter().flat_map(|events| &events.fields);
    let word = words.find(|word| word.name == event);
    found(word, || format!("the event \"{event}\""))
}

/// What an event carries as `field`. Fails for one that does not carry it.
pub fn event_field<'e>(word: &'e HywayField, field: &str) -> Written<&'e HywayField> {
    let carried = word.fields.iter().find(|carried| carried.name == field);
    found(carried, || {
        format!("the field \"{field}\" of the event \"{}\"", word.name)
    })
}

/// What the game's `events` say of the one that an `emit` sentence, `text`, reports with `pairs`.
/// Fails for an event they do not have, for a field it does not carry, and for one it carries that
/// the sentence leaves out.
pub fn emitted_word<'e>(
    events: &'e HywayItem,
    (event, pairs): (&str, &[HywayPair]),
    text: &str,
) -> Written<&'e HywayField> {
    let word = event_word(Some(events), event)?;
    for pair in pairs {
        event_field(word, &pair.name)?;
    }
    let is_left = |field: &&HywayField| pairs.iter().all(|pair| pair.name != field.name);
    match word.fields.iter().find(is_left) {
        None => Ok(word),
        Some(HywayField { name, .. }) => Err(refusal(format!(
            "hyway cannot write \"{text}\": the event carries \"{name}\" too"
        ))),
    }
}

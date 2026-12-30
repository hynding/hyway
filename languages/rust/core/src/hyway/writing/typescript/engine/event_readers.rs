use super::{event_list_reader, flat_read, TypeNamer};
use crate::hyway::writing::Game;
use crate::hyway::{HywayField, HywayItem};
use crate::patterns::naming_conventions::camel_case;

/// What reads one event, whose place has been read already.
fn event_reader(game: &Game, event: &HywayField, namer: TypeNamer) -> String {
    let members = event.fields.iter().map(|carried| {
        let read = flat_read(game, &carried.type_name, namer);
        format!(", {}: {read}", camel_case(&carried.name))
    });
    let members: String = members.collect();
    let taken = if members.is_empty() { "" } else { "next" };
    let name = camel_case(&event.name);
    format!("({taken}) => ({{ type: \"{name}\"{members} }}),")
}

/// What turns the flat array Rust reports `events` in back into the events: each is its place among
/// the game's events, then what it carries, one number after another.
pub fn event_readers(game: &Game, events: &HywayItem, namer: TypeNamer) -> [String; 2] {
    let type_name = namer(&events.phrase);
    let readers = events.fields.iter();
    let readers = readers.map(|event| event_reader(game, event, namer));
    let readers = readers.collect::<Vec<_>>().join("\n");
    let list_reader = event_list_reader(&type_name);
    [
        format!(
            "/** Reads what each event carries, in the order the game lists its events. */
const EVENT_READERS: readonly ((next: Next) => {type_name})[] = [
{readers}
];"
        ),
        format!(
            "/** The events a flat array holds: each one's place in the list above, then what it \
             carries. */
const {list_reader} = (flat: Float64Array): {type_name}[] => {{
let index = 0;
const next: Next = () => {{
index += 1;
return getRequiredItem(flat, index - 1);
}};
const events: {type_name}[] = [];
while (index < flat.length) events.push(getRequiredItem(EVENT_READERS, next())(next));
return events;
}};"
        ),
    ]
}

use cucumber::gherkin::Step;
use game_queue_sort::{Event, Item, Options, Pour, Status};

const EMPTY_SLOT: &str = ".";
const FIRST_KIND: u8 = b'A';
const QUEUE_SEPARATOR: char = '/';
const ITEM_SEPARATOR: char = ',';
const POUR_SEPARATOR: &str = ">";

/// Queues as rows of slots, bottom first, with "." for an empty slot.
pub struct QueueRows {
    pub queues: Vec<Vec<Item>>,
    pub queue_size: usize,
}

/// A letter names a kind: "A" is 0.
pub fn parse_item(letter: &str) -> Item {
    letter.as_bytes().first().expect("an item letter") - FIRST_KIND
}

pub fn format_item(item: Item) -> String {
    char::from(FIRST_KIND + item).to_string()
}

fn parse_rows<S: AsRef<str>>(rows: &[Vec<S>]) -> QueueRows {
    QueueRows {
        queues: rows
            .iter()
            .map(|row| {
                row.iter()
                    .map(AsRef::as_ref)
                    .filter(|&slot| slot != EMPTY_SLOT)
                    .map(parse_item)
                    .collect()
            })
            .collect(),
        queue_size: rows.first().map_or(0, Vec::len),
    }
}

/// Reads a queues table: one queue per row.
pub fn parse_queue_table(step: &Step) -> QueueRows {
    parse_rows(&step.table.as_ref().expect("step needs a table").rows)
}

/// Reads a queues string such as "A,B/.,.": "/" between queues and "," between slots.
pub fn parse_queue_text(text: &str) -> QueueRows {
    if text.is_empty() {
        return QueueRows {
            queues: Vec::new(),
            queue_size: 0,
        };
    }
    let rows: Vec<Vec<&str>> = text
        .split(QUEUE_SEPARATOR)
        .map(|queue| queue.split(ITEM_SEPARATOR).collect())
        .collect();
    parse_rows(&rows)
}

/// Writes queues in the table notation, so failures read like the scenario.
pub fn format_queues(queues: &[Vec<Item>], queue_size: usize) -> String {
    queues
        .iter()
        .map(|queue| {
            (0..queue_size)
                .map(|slot| {
                    queue
                        .get(slot)
                        .map_or(EMPTY_SLOT.to_string(), |&item| format_item(item))
                })
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// Writes pours as "1>5,2>1", counting queues from 1.
pub fn format_pours(pours: &[Pour]) -> String {
    pours
        .iter()
        .map(|pour| format!("{}{POUR_SEPARATOR}{}", pour.from + 1, pour.to + 1))
        .collect::<Vec<_>>()
        .join(",")
}

/// Reads a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    step.table
        .as_ref()
        .expect("step needs a table")
        .rows
        .iter()
        .fold(Options::default(), |options, row| {
            let value: usize = row[1].parse().expect("an option number");
            match row[0].as_str() {
                "queue size" => Options {
                    queue_size: value,
                    ..options
                },
                "kinds" => Options {
                    kinds: value,
                    ..options
                },
                "empty queues" => Options {
                    empty_queues: value,
                    ..options
                },
                other => panic!("unknown queue sort option {other:?}"),
            }
        })
}

/// Canonical event name used in scenarios, e.g. "pour".
pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Select { .. } => "select",
        Event::Deselect { .. } => "deselect",
        Event::Pour(_) => "pour",
        Event::Reject(_) => "reject",
        Event::Undo(_) => "undo",
        Event::Fill { .. } => "fill",
        Event::Solve => "solve",
        Event::Stuck => "stuck",
    }
}

/// Canonical status name used in scenarios.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Solved => "solved",
        Status::Stuck => "stuck",
    }
}

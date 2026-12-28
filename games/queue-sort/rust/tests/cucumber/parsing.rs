use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_queue_sort::{Event, ListMove, Options, Status};

/// Reads a two-column table of option names and values; the rest keep their defaults.
pub fn parse_options(step: &Step) -> Options {
    let mut options = Options::default();
    for row in &step.table.as_ref().expect("the step has a table").rows {
        read_option(&mut options, &row[0], &row[1]);
    }
    options
}

fn read_option(options: &mut Options, name: &str, value: &str) {
    match name {
        "queue size" => options.queue_size = value.parse().expect("queue size"),
        "kinds" => options.kinds = value.parse().expect("kinds"),
        "empty queues" => options.empty_queues = value.parse().expect("empty queues"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Solved => "solved",
        Status::Stuck => "stuck",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Select { .. } => "select",
        Event::Deselect { .. } => "deselect",
        Event::Pour { .. } => "pour",
        Event::Reject { .. } => "reject",
        Event::Undo { .. } => "undo",
        Event::Fill { .. } => "fill",
        Event::Solve => "solve",
        Event::Stuck => "stuck",
    }
}

/// Reads the step's table of numbers, row by row; "." is 0.
pub fn parse_count_table(step: &Step) -> Vec<Vec<usize>> {
    let table = step.table.as_ref().expect("the step has a table");
    let read = |text: &String| match text.as_str() {
        "." => 0,
        digits => digits.parse().expect("a number or a dot"),
    };
    table
        .rows
        .iter()
        .map(|row| row.iter().map(read).collect())
        .collect()
}

/// Reads rows of numbers: "/" stands between rows, "," between the numbers of one and "." is 0.
pub fn parse_count_rows(text: &str) -> Vec<Vec<usize>> {
    if text.is_empty() {
        return Vec::new();
    }
    let read = |cell: &str| match cell {
        "." => 0,
        digits => digits.parse().expect("a number or a dot"),
    };
    text.split('/')
        .map(|row| row.split(',').map(read).collect())
        .collect()
}

/// Reads a count.
pub fn parse_count(text: &str) -> usize {
    text.trim().parse().expect("a count")
}

/// Reads the step's table: a list move per row, under the names of its fields.
pub fn parse_list_move_table(step: &Step) -> Vec<ListMove> {
    let table = step.table.as_ref().expect("the step has a table");
    let (names, rows) = table
        .rows
        .split_first()
        .expect("the table names its fields");
    let read_row = |row: &Vec<String>| {
        let read = |name: &str| {
            let place = names.iter().position(|each| each == name);
            row[place.expect("the table has a column for each field")].clone()
        };
        ListMove {
            from: parse_count(&read("from")),
            to: parse_count(&read("to")),
            count: parse_count(&read("count")),
        }
    };
    rows.iter().map(read_row).collect()
}

/// Gives the message that making something is refused with.
pub fn refusal_message<Made>(make: impl FnOnce() -> Made) -> String {
    let Err(refusal) = catch_unwind(AssertUnwindSafe(make)) else {
        panic!("nothing was refused");
    };
    refusal
        .downcast_ref::<String>()
        .cloned()
        .or_else(|| refusal.downcast_ref::<&str>().map(ToString::to_string))
        .expect("a refusal has a message")
}

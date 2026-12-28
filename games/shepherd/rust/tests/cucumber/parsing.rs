use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_shepherd::{Critter, Event, Kind, Options, Status};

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
        "rounds" => options.rounds = value.parse().expect("rounds"),
        "pen size" => options.pen_size = value.parse().expect("pen size"),
        "stray chance" => options.stray_chance = value.parse().expect("stray chance"),
        "spread" => options.spread = value.parse().expect("spread"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Reads a kind as a scenario writes it.
pub fn parse_kind(text: &str) -> Kind {
    match text {
        "left" => Kind::Left,
        "right" => Kind::Right,
        "stray" => Kind::Stray,
        other => panic!("unknown kind {other:?}"),
    }
}

/// Writes a kind as a scenario writes it.
pub fn kind_name(kind: Kind) -> &'static str {
    match kind {
        Kind::Left => "left",
        Kind::Right => "right",
        Kind::Stray => "stray",
    }
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
        Status::Lost => "lost",
        Status::Tied => "tied",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Sorted { .. } => "sorted",
        Event::Penned { .. } => "penned",
        Event::Over { .. } => "over",
    }
}

/// Reads a number.
pub fn parse_number(text: &str) -> f64 {
    text.trim().parse().expect("a number")
}

/// Reads the step's table: a critter per row, under the names of its fields.
pub fn parse_critter_table(step: &Step) -> Vec<Critter> {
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
        Critter {
            look: read("look")
                .split(',')
                .map(parse_number)
                .collect::<Vec<_>>(),
            kind: parse_kind(&read("kind")),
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

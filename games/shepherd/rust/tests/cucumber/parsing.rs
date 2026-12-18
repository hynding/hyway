//! Step text to values and back, with no assertions.

use std::panic::{catch_unwind, AssertUnwindSafe};

use cucumber::gherkin::Step;
use game_shepherd::{Critter, Event, Kind, Options, Status};

/// Reads a canonical kind word: "left", "right" or "stray".
pub fn parse_kind(word: &str) -> Kind {
    match word {
        "left" => Kind::Left,
        "right" => Kind::Right,
        "stray" => Kind::Stray,
        other => panic!("unknown kind {other:?}"),
    }
}

pub fn kind_name(kind: Kind) -> &'static str {
    match kind {
        Kind::Left => "left",
        Kind::Right => "right",
        Kind::Stray => "stray",
    }
}

pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
        Status::Lost => "lost",
        Status::Tied => "tied",
    }
}

pub fn event_name(event: &Event) -> &'static str {
    match event {
        Event::Sorted { .. } => "sorted",
        Event::Penned { .. } => "penned",
        Event::Over { .. } => "over",
    }
}

/// Reads "0.2,0.3,0.4".
pub fn parse_features(text: &str) -> Vec<f64> {
    text.split(',')
        .map(|value| value.parse().expect("features are numbers"))
        .collect()
}

/// Options from a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    let table = step.table.as_ref().expect("the step needs a table");
    let mut options = Options::default();
    for row in &table.rows {
        let value = &row[1];
        match row[0].as_str() {
            "rounds" => options.rounds = value.parse().expect("rounds is a number"),
            "pen size" => options.pen_size = value.parse().expect("pen size is a number"),
            "stray chance" => options.stray_chance = value.parse().expect("a number"),
            "spread" => options.spread = value.parse().expect("spread is a number"),
            other => panic!("unknown option {other:?}"),
        }
    }
    options
}

/// Critters from a table of pen, then each feature, with a header row.
pub fn parse_pens(step: &Step) -> Vec<Critter> {
    let table = step.table.as_ref().expect("the step needs a table");
    table.rows[1..]
        .iter()
        .map(|row| Critter {
            kind: parse_kind(&row[0]),
            features: parse_features(&row[1..].join(",")),
        })
        .collect()
}

/// The message `action` panics with; fails when it does not panic.
pub fn panic_message<T>(action: impl FnOnce() -> T) -> String {
    let payload = catch_unwind(AssertUnwindSafe(action))
        .err()
        .expect("expected a failure, but it succeeded");
    payload
        .downcast_ref::<&str>()
        .map(ToString::to_string)
        .or_else(|| payload.downcast_ref::<String>().cloned())
        .expect("the panic has a message")
}

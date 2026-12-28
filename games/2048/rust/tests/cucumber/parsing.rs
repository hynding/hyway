use cucumber::gherkin::Step;
use game_2048::{Direction, Event, Options, Status};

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
        "size" => options.size = value.parse().expect("size"),
        "target" => options.target = value.parse().expect("target"),
        "four chance" => options.four_chance = value.parse().expect("four chance"),
        "start tiles" => options.start_tiles = value.parse().expect("start tiles"),
        "extra start tiles" => {
            options.extra_start_tiles = value.parse().expect("extra start tiles");
        }
        "random start tiles" => options.random_start_tiles = value == "true",
        other => panic!("unknown option {other:?}"),
    }
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Playing => "playing",
        Status::Won => "won",
        Status::Lost => "lost",
    }
}

/// Reads a direction as a scenario writes it.
pub fn parse_direction(text: &str) -> Direction {
    match text {
        "up" => Direction::Up,
        "down" => Direction::Down,
        "left" => Direction::Left,
        "right" => Direction::Right,
        other => panic!("unknown direction {other:?}"),
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Move { .. } => "move",
        Event::Merge { .. } => "merge",
        Event::Spawn { .. } => "spawn",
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

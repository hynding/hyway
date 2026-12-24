use cucumber::gherkin::Step;
use game_snake::{DeathReason, Direction, Event, Options, Point, Status};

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
        "width" => options.width = value.parse().expect("width"),
        "height" => options.height = value.parse().expect("height"),
        "wrap" => options.wrap = value == "true",
        "initial length" => options.initial_length = value.parse().expect("initial length"),
        "points per food" => options.points_per_food = value.parse().expect("points per food"),
        "input buffer" => options.input_buffer = value.parse().expect("input buffer"),
        "base interval ms" => options.base_interval_ms = value.parse().expect("base interval ms"),
        "min interval ms" => options.min_interval_ms = value.parse().expect("min interval ms"),
        "speedup ms" => options.speedup_ms = value.parse().expect("speedup ms"),
        other => panic!("unknown option {other:?}"),
    }
}

/// Writes a status as a scenario writes it.
pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Ready => "ready",
        Status::Playing => "playing",
        Status::Paused => "paused",
        Status::Won => "won",
        Status::Lost => "lost",
    }
}

/// Writes a death reason as a scenario writes it.
pub fn death_reason_name(death_reason: DeathReason) -> &'static str {
    match death_reason {
        DeathReason::Wall => "wall",
        DeathReason::SelfCollision => "self",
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

/// Writes a direction as a scenario writes it.
pub fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

/// Writes an event as a scenario writes it.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Move { .. } => "move",
        Event::Eat { .. } => "eat",
        Event::SpawnFood { .. } => "spawn food",
        Event::Die { .. } => "die",
        Event::Win => "win",
    }
}

/// Reads a grid point written as "x,y".
pub fn parse_grid_point(text: &str) -> Point {
    let mut parts = text.split(',');
    Point {
        x: parts.next().expect("x").parse().expect("x"),
        y: parts.next().expect("y").parse().expect("y"),
    }
}

/// Writes a grid point as "x,y".
pub fn grid_point_text(grid_point: Point) -> String {
    format!("{},{}", grid_point.x, grid_point.y)
}

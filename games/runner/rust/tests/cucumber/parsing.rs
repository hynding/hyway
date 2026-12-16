use cucumber::gherkin::Step;
use game_runner::{Action, Event, Movement, ObstacleKind, Options, Status};

/// Reads a two-column table of canonical option names and values.
pub fn parse_options(step: &Step) -> Options {
    let rows = &step.table.as_ref().expect("step needs a table").rows;
    rows.iter().fold(Options::default(), |options, row| {
        apply_option(options, &row[0], &row[1])
    })
}

fn apply_option(mut options: Options, name: &str, value: &str) -> Options {
    let number = || {
        value
            .parse::<i64>()
            .unwrap_or_else(|_| panic!("{name} needs a number"))
    };
    if name == "action buffer ticks" {
        options.action_buffer_ticks =
            u32::try_from(number()).unwrap_or_else(|_| panic!("{name} needs a count"));
        return options;
    }
    *number_option(&mut options, name) = number();
    options
}

/// The whole-number option a canonical name refers to.
fn number_option<'a>(options: &'a mut Options, name: &str) -> &'a mut i64 {
    match name {
        "base speed" => &mut options.base_speed,
        "max speed" => &mut options.max_speed,
        "speed step" => &mut options.speed_step,
        "level distance" => &mut options.level_distance,
        "base spawn gap" => &mut options.base_spawn_gap,
        "min spawn gap" => &mut options.min_spawn_gap,
        "spawn gap step" => &mut options.spawn_gap_step,
        "max wave size" => &mut options.max_wave_size,
        "levels per wave size" => &mut options.levels_per_wave_size,
        other => panic!("unknown runner option {other:?}"),
    }
}

/// Reads actions written as "jump,shoot".
pub fn parse_actions(text: &str) -> Vec<Action> {
    text.split(',')
        .map(|name| match name {
            "jump" => Action::Jump,
            "slide" => Action::Slide,
            "shoot" => Action::Shoot,
            "kick" => Action::Kick,
            other => panic!("unknown action {other:?}"),
        })
        .collect()
}

pub fn parse_obstacle_kind(name: &str) -> ObstacleKind {
    match name {
        "hurdle" => ObstacleKind::Hurdle,
        "beam" => ObstacleKind::Beam,
        "drone" => ObstacleKind::Drone,
        "brute" => ObstacleKind::Brute,
        other => panic!("unknown obstacle {other:?}"),
    }
}

pub fn obstacle_kind_name(kind: Option<ObstacleKind>) -> &'static str {
    match kind {
        Some(ObstacleKind::Hurdle) => "hurdle",
        Some(ObstacleKind::Beam) => "beam",
        Some(ObstacleKind::Drone) => "drone",
        Some(ObstacleKind::Brute) => "brute",
        None => "none",
    }
}

/// Canonical event name used in scenarios.
pub fn event_name(event: Event) -> &'static str {
    match event {
        Event::Jump => "jump",
        Event::Land => "land",
        Event::Slide => "slide",
        Event::Shoot { .. } => "shoot",
        Event::Kick => "kick",
        Event::Defeat { .. } => "defeat",
        Event::Spawn { .. } => "spawn",
        Event::Die { .. } => "die",
    }
}

pub fn status_name(status: Status) -> &'static str {
    match status {
        Status::Ready => "ready",
        Status::Playing => "playing",
        Status::Paused => "paused",
        Status::Lost => "lost",
    }
}

pub fn movement_name(movement: Movement) -> &'static str {
    match movement {
        Movement::Running => "running",
        Movement::Jumping => "jumping",
        Movement::Falling => "falling",
        Movement::Sliding => "sliding",
    }
}

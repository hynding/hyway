//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_precision_loss,
    reason = "JavaScript numbers: ids, ticks and distances stay far below 2^31 and 2^53"
)]

use wasm_bindgen::prelude::*;

use crate::{Action, Attack, GameState, Movement, ObstacleKind, Options, SeededRng, Status};

/// Obstacle kinds by the code `obstacles()` uses for them.
const OBSTACLE_KINDS: [ObstacleKind; 4] = [
    ObstacleKind::Hurdle,
    ObstacleKind::Beam,
    ObstacleKind::Drone,
    ObstacleKind::Brute,
];

fn parse_action(name: &str) -> Option<Action> {
    match name {
        "jump" => Some(Action::Jump),
        "slide" => Some(Action::Slide),
        "shoot" => Some(Action::Shoot),
        "kick" => Some(Action::Kick),
        _ => None,
    }
}

fn kind_code(kind: ObstacleKind) -> i32 {
    OBSTACLE_KINDS
        .iter()
        .position(|&k| k == kind)
        .expect("every kind has a code") as i32
}

#[wasm_bindgen(js_name = RunnerGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
}

#[wasm_bindgen(js_class = RunnerGame)]
impl Game {
    /// A new game with the default options and the given caps.
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, max_speed: i32, max_wave_size: i32) -> Game {
        let options = Options {
            max_speed: i64::from(max_speed),
            max_wave_size: i64::from(max_wave_size),
            ..Options::default()
        };
        Game {
            state: GameState::new(options),
            rng: SeededRng::new(u64::from(seed)),
        }
    }

    /// `"hurdle,beam,drone,brute"`: obstacle kind names in code order.
    #[must_use]
    pub fn obstacle_kinds() -> String {
        "hurdle,beam,drone,brute".to_string()
    }

    /// `"ready"`, `"playing"`, `"paused"` or `"lost"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Ready => "ready",
            Status::Playing => "playing",
            Status::Paused => "paused",
            Status::Lost => "lost",
        }
        .to_string()
    }

    /// The obstacle kind that hit the player, or empty while alive.
    #[must_use]
    pub fn death_cause(&self) -> String {
        match self.state.death_cause {
            Some(ObstacleKind::Hurdle) => "hurdle",
            Some(ObstacleKind::Beam) => "beam",
            Some(ObstacleKind::Drone) => "drone",
            Some(ObstacleKind::Brute) => "brute",
            None => "",
        }
        .to_string()
    }

    /// Ticks since the player was hit.
    #[must_use]
    pub fn death_ticks(&self) -> u32 {
        self.state.death_ticks
    }

    #[must_use]
    pub fn distance(&self) -> f64 {
        self.state.distance as f64
    }

    #[must_use]
    pub fn speed(&self) -> f64 {
        self.state.speed() as f64
    }

    #[must_use]
    pub fn level(&self) -> f64 {
        self.state.level() as f64
    }

    #[must_use]
    pub fn score(&self) -> f64 {
        self.state.score as f64
    }

    /// `"running"`, `"jumping"`, `"falling"` or `"sliding"`.
    #[must_use]
    pub fn movement(&self) -> String {
        match self.state.player.movement {
            Movement::Running => "running",
            Movement::Jumping => "jumping",
            Movement::Falling => "falling",
            Movement::Sliding => "sliding",
        }
        .to_string()
    }

    /// `"none"`, `"shooting"` or `"kicking"`.
    #[must_use]
    pub fn attack(&self) -> String {
        match self.state.player.attack {
            Attack::None => "none",
            Attack::Shooting => "shooting",
            Attack::Kicking => "kicking",
        }
        .to_string()
    }

    /// `[x, altitude, width, height, movement ticks, attack ticks]`.
    #[must_use]
    pub fn player(&self) -> Vec<i32> {
        let p = &self.state.player;
        let r = p.rect();
        vec![
            r.x,
            r.y,
            r.width,
            r.height,
            p.movement_ticks as i32,
            p.attack_ticks as i32,
        ]
    }

    /// Flat `[id, kind code, x, altitude, width, height, defeated (0/1), ticks, ...]`.
    #[must_use]
    pub fn obstacles(&self) -> Vec<i32> {
        self.state
            .obstacles
            .iter()
            .flat_map(|o| {
                let r = o.rect();
                [
                    o.id as i32,
                    kind_code(o.kind),
                    r.x,
                    r.y,
                    r.width,
                    r.height,
                    i32::from(o.defeated),
                    o.ticks as i32,
                ]
            })
            .collect()
    }

    /// Flat `[id, x, altitude, ...]`.
    #[must_use]
    pub fn projectiles(&self) -> Vec<i32> {
        self.state
            .projectiles
            .iter()
            .flat_map(|p| [p.id as i32, p.x, p.altitude])
            .collect()
    }

    /// Sends `"jump"`, `"slide"`, `"shoot"` or `"kick"`; returns false for any other name.
    pub fn act(&mut self, action: &str) -> bool {
        let Some(action) = parse_action(action) else {
            return false;
        };
        self.state.act(action);
        true
    }

    pub fn toggle_pause(&mut self) {
        self.state.toggle_pause();
    }

    pub fn tick(&mut self) {
        self.state.tick(&mut self.rng);
    }

    pub fn restart(&mut self) {
        self.state = GameState::new(self.state.options);
    }
}

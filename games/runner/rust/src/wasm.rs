//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{
    Action, Attack, GameState, Movement, Obstacle, ObstacleKind, Options, Projectile, Rect, Status,
};

fn flat_usize(each: usize) -> f64 {
    f64::from(u32::try_from(each).expect("the number fits in a u32"))
}

/// How many items there are, then each.
fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
    flat.push(flat_usize(items.len()));
    for each in items {
        push(flat, *each);
    }
}

fn parse_action(name: &str) -> Option<Action> {
    match name {
        "jump" => Some(Action::Jump),
        "slide" => Some(Action::Slide),
        "shoot" => Some(Action::Shoot),
        "kick" => Some(Action::Kick),
        _ => None,
    }
}

fn obstacle_kind_place(each: ObstacleKind) -> f64 {
    match each {
        ObstacleKind::Hurdle => 0.0,
        ObstacleKind::Beam => 1.0,
        ObstacleKind::Drone => 2.0,
        ObstacleKind::Brute => 3.0,
    }
}

fn push_rect(flat: &mut Vec<f64>, each: Rect) {
    flat.push(f64::from(each.x));
    flat.push(f64::from(each.y));
    flat.push(f64::from(each.width));
    flat.push(f64::from(each.height));
}

fn push_obstacle(flat: &mut Vec<f64>, each: Obstacle) {
    flat.push(f64::from(each.id));
    flat.push(obstacle_kind_place(each.kind));
    push_rect(flat, each.body);
    flat.push(f64::from(u8::from(each.defeated)));
    flat.push(f64::from(each.ticks));
}

fn push_projectile(flat: &mut Vec<f64>, each: Projectile) {
    flat.push(f64::from(each.id));
    push_rect(flat, each.body);
}

#[wasm_bindgen(js_name = RunnerGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = RunnerGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, max_speed: i32, max_wave_size: i32) -> Game {
        let options = Options {
            max_speed,
            max_wave_size,
            ..Options::default()
        };
        let rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(options);
        Game {
            state,
            rng,
            options,
        }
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

    /// `"hurdle"`, `"beam"`, `"drone"` or `"brute"`, or `undefined` when there is none. What hit the player.
    #[must_use]
    pub fn death_cause(&self) -> Option<String> {
        self.state.death_cause.map(|each| {
            match each {
                ObstacleKind::Hurdle => "hurdle",
                ObstacleKind::Beam => "beam",
                ObstacleKind::Drone => "drone",
                ObstacleKind::Brute => "brute",
            }
            .to_string()
        })
    }

    /// Ticks since the player was hit; drives the death animation.
    #[must_use]
    pub fn death_ticks(&self) -> i32 {
        self.state.death_ticks
    }

    /// World units scrolled so far.
    #[must_use]
    pub fn distance(&self) -> i32 {
        self.state.distance
    }

    /// World units scrolled per tick; rises each level up to `max speed`.
    #[must_use]
    pub fn speed(&self) -> i32 {
        self.state.speed()
    }

    /// The level of difficulty: one per `level distance` run.
    #[must_use]
    pub fn level(&self) -> i32 {
        self.state.level()
    }

    /// Points for the distance run and for each defeated obstacle.
    #[must_use]
    pub fn score(&self) -> i32 {
        self.state.score()
    }

    /// `[x, y, width, height]`. The player's hit box, lower in a slide.
    #[must_use]
    pub fn player_body(&self) -> Vec<i32> {
        vec![
            self.state.player_body().x,
            self.state.player_body().y,
            self.state.player_body().width,
            self.state.player_body().height,
        ]
    }

    /// `"running"`, `"jumping"`, `"falling"` or `"sliding"`.
    #[must_use]
    pub fn movement(&self) -> String {
        match self.state.movement {
            Movement::Running => "running",
            Movement::Jumping => "jumping",
            Movement::Falling => "falling",
            Movement::Sliding => "sliding",
        }
        .to_string()
    }

    /// Ticks since `movement` last changed; drives animation.
    #[must_use]
    pub fn movement_ticks(&self) -> i32 {
        self.state.movement_ticks
    }

    /// `"none"`, `"shooting"` or `"kicking"`.
    #[must_use]
    pub fn attack(&self) -> String {
        match self.state.attack {
            Attack::None => "none",
            Attack::Shooting => "shooting",
            Attack::Kicking => "kicking",
        }
        .to_string()
    }

    /// Ticks since `attack` started.
    #[must_use]
    pub fn attack_ticks(&self) -> i32 {
        self.state.attack_ticks
    }

    /// As one flat array, each list after its length.
    #[must_use]
    pub fn obstacles(&self) -> Vec<f64> {
        let shown = &self.state.obstacles;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        push_each(flat, shown, push_obstacle);
        numbers
    }

    /// As one flat array, each list after its length.
    #[must_use]
    pub fn projectiles(&self) -> Vec<f64> {
        let shown = &self.state.projectiles;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        push_each(flat, shown, push_projectile);
        numbers
    }

    /// Does an action for the player: jump, slide, shoot or kick. One that cannot run yet waits a few
    /// ticks for its chance, and a slide in the air also drops the player faster. An action while the
    /// game is ready starts it.
    pub fn act(&mut self, action: &str) {
        if let Some(read) = parse_action(action) {
            self.state.act(read);
        }
    }

    /// Pauses a game that is being played, or resumes a paused one.
    pub fn toggle_pause(&mut self) {
        self.state.toggle_pause();
    }

    /// Advances the game by one tick. While it is lost it only counts `death ticks`, so the host can time
    /// a death animation; in any other status but playing it does nothing.
    pub fn tick(&mut self) {
        self.state.tick(&mut self.rng);
    }

    pub fn restart(&mut self) {
        self.state = GameState::new(self.options);
    }
}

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

fn status_place(each: Status) -> f64 {
    match each {
        Status::Ready => 0.0,
        Status::Playing => 1.0,
        Status::Paused => 2.0,
        Status::Lost => 3.0,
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

fn movement_place(each: Movement) -> f64 {
    match each {
        Movement::Running => 0.0,
        Movement::Jumping => 1.0,
        Movement::Falling => 2.0,
        Movement::Sliding => 3.0,
    }
}

fn attack_place(each: Attack) -> f64 {
    match each {
        Attack::None => 0.0,
        Attack::Shooting => 1.0,
        Attack::Kicking => 2.0,
    }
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

    /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
    /// among its words, and what may be nothing after a 1 or as a 0. In order:
    /// `status`, `death cause`, `death ticks`, `distance`, `speed`, `level`, `score`, `player body`, `movement`, `movement ticks`, `attack`, `attack ticks`, `obstacles`, `projectiles`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(status_place(self.state.status));
        if let Some(each) = self.state.death_cause {
            flat.push(1.0);
            flat.push(obstacle_kind_place(each));
        } else {
            flat.push(0.0);
        }
        flat.push(f64::from(self.state.death_ticks));
        flat.push(f64::from(self.state.distance));
        flat.push(f64::from(self.state.speed()));
        flat.push(f64::from(self.state.level()));
        flat.push(f64::from(self.state.score()));
        push_rect(flat, self.state.player_body());
        flat.push(movement_place(self.state.movement));
        flat.push(f64::from(self.state.movement_ticks));
        flat.push(attack_place(self.state.attack));
        flat.push(f64::from(self.state.attack_ticks));
        push_each(flat, &self.state.obstacles, push_obstacle);
        push_each(flat, &self.state.projectiles, push_projectile);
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

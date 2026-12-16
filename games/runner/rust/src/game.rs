#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "speeds, wave sizes and per-tick event counts are small and never negative"
)]

use hyway_core::data_structures::arrays::random_item;
use hyway_core::math::geometry::{is_rect_overlapping, Rect};
use hyway_core::math::random::Rng;

use crate::constants::{
    DISTANCE_PER_POINT, PLAYER_WIDTH, PLAYER_X, POINTS_PER_DEFEAT, PROJECTILE_HEIGHT,
    PROJECTILE_SPEED, PROJECTILE_WIDTH, VIEW_WIDTH,
};
use crate::obstacles::obstacle_start_x;
use crate::options::Options;
use crate::player::Player;
use crate::types::{
    Action, Attack, BufferedAction, Event, Obstacle, ObstacleKind, Projectile, Status,
};
use crate::waves::{wave_length, WAVE_PATTERNS};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub status: Status,
    /// World units scrolled so far.
    pub distance: i64,
    /// Distance at which the next wave spawns.
    pub next_wave_distance: i64,
    pub player: Player,
    pub obstacles: Vec<Obstacle>,
    pub projectiles: Vec<Projectile>,
    pub buffered_actions: Vec<BufferedAction>,
    pub defeated: i64,
    pub score: i64,
    pub death_cause: Option<ObstacleKind>,
    /// Ticks since the player was hit; drives the death animation.
    pub death_ticks: u32,
    pub next_id: u32,
    pub options: Options,
}

fn projectile_rect(projectile: &Projectile) -> Rect {
    Rect {
        x: projectile.x,
        y: projectile.altitude,
        width: PROJECTILE_WIDTH,
        height: PROJECTILE_HEIGHT,
    }
}

impl GameState {
    /// Creates a game in `Status::Ready`; the first action (or `start`) begins it.
    ///
    /// # Panics
    /// On invalid options (see `Options::validate`).
    #[must_use]
    pub fn new(options: Options) -> Self {
        options.validate();
        Self {
            status: Status::Ready,
            distance: 0,
            next_wave_distance: options.base_spawn_gap,
            player: Player::default(),
            obstacles: Vec::new(),
            projectiles: Vec::new(),
            buffered_actions: Vec::new(),
            defeated: 0,
            score: 0,
            death_cause: None,
            death_ticks: 0,
            next_id: 1,
            options,
        }
    }

    pub fn start(&mut self) {
        if self.status == Status::Ready {
            self.status = Status::Playing;
        }
    }

    pub fn toggle_pause(&mut self) {
        self.status = match self.status {
            Status::Playing => Status::Paused,
            Status::Paused => Status::Playing,
            s => s,
        };
    }

    fn shoot(&mut self) -> Option<Event> {
        if !self.player.attack(Attack::Shooting) {
            return None;
        }
        let projectile = Projectile {
            id: self.next_id,
            x: PLAYER_X + PLAYER_WIDTH,
            altitude: self.player.muzzle_altitude(),
        };
        self.next_id += 1;
        self.projectiles.push(projectile);
        Some(Event::Shoot {
            projectile_id: projectile.id,
        })
    }

    /// Runs an action now, or returns `None` when the player can't do it yet.
    fn perform(&mut self, action: Action) -> Option<Event> {
        match action {
            Action::Jump => self.player.jump().then_some(Event::Jump),
            Action::Slide => self.player.slide().then_some(Event::Slide),
            Action::Shoot => self.shoot(),
            Action::Kick => self.player.attack(Attack::Kicking).then_some(Event::Kick),
        }
    }

    /// Keeps one pending copy of each action, with a fresh timer.
    fn buffer(&mut self, action: Action) {
        self.buffered_actions.retain(|entry| entry.action != action);
        self.buffered_actions.push(BufferedAction {
            action,
            ticks_left: self.options.action_buffer_ticks,
        });
    }

    /// Runs an action for the player: jump (up), slide (down), shoot (right) or kick (left).
    /// An action that can't run yet (a jump in the air, a second attack) waits a few ticks for its chance,
    /// and a slide in the air also drops the player faster. An action while `Ready` starts the game.
    pub fn act(&mut self, action: Action) -> Vec<Event> {
        if !matches!(self.status, Status::Ready | Status::Playing) {
            return Vec::new();
        }
        self.start();
        if let Some(event) = self.perform(action) {
            return vec![event];
        }
        if action == Action::Slide && self.player.is_airborne() {
            self.player.fast_fall();
        }
        self.buffer(action);
        Vec::new()
    }

    fn run_buffered_actions(&mut self) -> Vec<Event> {
        let pending = std::mem::take(&mut self.buffered_actions);
        let mut events = Vec::new();
        for entry in pending {
            match self.perform(entry.action) {
                Some(event) => events.push(event),
                None if entry.ticks_left > 1 => {
                    self.buffered_actions.push(BufferedAction {
                        ticks_left: entry.ticks_left - 1,
                        ..entry
                    });
                }
                None => {}
            }
        }
        events
    }

    fn scroll(&mut self) {
        let pace = self.speed();
        self.distance += pace;
        for obstacle in &mut self.obstacles {
            obstacle.advance(pace as i32);
        }
        for projectile in &mut self.projectiles {
            projectile.x += PROJECTILE_SPEED;
        }
    }

    /// Each shot removes the first drone it touches, and itself.
    fn resolve_shots(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        let obstacles = &mut self.obstacles;
        self.projectiles.retain(|projectile| {
            let target = obstacles.iter_mut().find(|obstacle| {
                obstacle.is_defeatable_by(Action::Shoot)
                    && is_rect_overlapping(projectile_rect(projectile), obstacle.rect())
            });
            let Some(target) = target else { return true };
            target.defeat();
            events.push(Event::Defeat {
                obstacle_id: target.id,
                kind: target.kind,
            });
            false
        });
        self.defeated += events.len() as i64;
        events
    }

    /// A kick removes every chaser within reach behind the player.
    fn resolve_kicks(&mut self) -> Vec<Event> {
        if self.player.attack != Attack::Kicking {
            return Vec::new();
        }
        let reach = self.player.kick_rect();
        let mut events = Vec::new();
        for obstacle in &mut self.obstacles {
            if obstacle.is_defeatable_by(Action::Kick)
                && is_rect_overlapping(reach, obstacle.rect())
            {
                obstacle.defeat();
                events.push(Event::Defeat {
                    obstacle_id: obstacle.id,
                    kind: obstacle.kind,
                });
            }
        }
        self.defeated += events.len() as i64;
        events
    }

    fn collided_obstacle(&self) -> Option<ObstacleKind> {
        let body = self.player.rect();
        self.obstacles
            .iter()
            .find(|obstacle| !obstacle.defeated && is_rect_overlapping(body, obstacle.rect()))
            .map(|obstacle| obstacle.kind)
    }

    fn prune(&mut self) {
        self.obstacles.retain(|obstacle| !obstacle.is_gone());
        self.projectiles
            .retain(|projectile| projectile.x <= VIEW_WIDTH);
    }

    /// Spawns the next wave once the distance reaches it, picking a random pattern no bigger than the wave size.
    fn spawn_wave(&mut self, rng: &mut impl Rng) -> Vec<Event> {
        if self.distance < self.next_wave_distance {
            return Vec::new();
        }
        let size = self.wave_size() as usize;
        let eligible: Vec<_> = WAVE_PATTERNS
            .iter()
            .filter(|pattern| pattern.len() <= size)
            .collect();
        let wave =
            **random_item(&eligible, rng).expect("max wave size is at least 1, so a wave fits");
        let mut events = Vec::new();
        for entry in wave {
            let obstacle = Obstacle {
                id: self.next_id,
                kind: entry.kind,
                x: obstacle_start_x(entry.kind, entry.offset),
                defeated: false,
                ticks: 0,
            };
            self.next_id += 1;
            self.obstacles.push(obstacle);
            events.push(Event::Spawn {
                obstacle_id: obstacle.id,
                kind: obstacle.kind,
            });
        }
        self.next_wave_distance = self.distance + i64::from(wave_length(wave)) + self.spawn_gap();
        events
    }

    fn update_score(&mut self) {
        self.score = self.distance / DISTANCE_PER_POINT + self.defeated * POINTS_PER_DEFEAT;
    }

    /// Advances the game one tick (1/60 s). While `Lost` it only counts `death_ticks`, so the host can
    /// time a death animation; in any other status but `Playing` it does nothing.
    pub fn tick(&mut self, rng: &mut impl Rng) -> Vec<Event> {
        if self.status == Status::Lost {
            self.death_ticks += 1;
            return Vec::new();
        }
        if self.status != Status::Playing {
            return Vec::new();
        }
        let mut events = self.run_buffered_actions();
        events.extend(self.player.step());
        self.scroll();
        events.extend(self.resolve_shots());
        events.extend(self.resolve_kicks());

        if let Some(cause) = self.collided_obstacle() {
            self.status = Status::Lost;
            self.death_cause = Some(cause);
            self.update_score();
            events.push(Event::Die { cause });
            return events;
        }
        self.prune();
        events.extend(self.spawn_wave(rng));
        self.update_score();
        events
    }
}

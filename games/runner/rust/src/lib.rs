//! Infinite runner in a wide 2.4:1 view. Jump hurdles, slide under beams, shoot drones and kick the
//! brutes chasing from behind, as speed and waves of obstacles build up to configurable caps.
//! Tick-based, pure and UI-agnostic: the host calls `tick` 60 times a second, sends actions with
//! `act`, and renders the resulting state. Distances are whole world units and times are ticks;
//! altitude grows upward from the ground, and x grows rightward across the view.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::random_item;
use hyway_core::math::geometry::is_rect_overlapping;
use hyway_core::math::ramp::ramped_number;

pub use hyway_core::math::geometry::Rect;
pub use hyway_core::math::random::Rng;

/// How often the host calls `tick`.
pub const TICKS_PER_SECOND: i32 = 60;

/// The width of the view, 2.4 times its height: close to the 2.39:1 cinema ratio.
pub const VIEW_WIDTH: i32 = 2400;

/// The height of the view.
pub const VIEW_HEIGHT: i32 = 1000;

/// The most obstacles a wave in `wave pieces` has, and so the highest max wave size.
pub const LARGEST_WAVE_SIZE: i32 = 3;

/// World units run for one point.
const DISTANCE_PER_POINT: i32 = 10;

/// Points for each obstacle shot or kicked.
const POINTS_PER_DEFEAT: i32 = 50;

/// How many waves `wave pieces` holds, numbered from 0.
const WAVE_COUNT: i32 = 10;

/// Every wave, piece by piece.
const WAVE_PIECES: [WavePiece; 18] = [
    WavePiece {
        wave: 0,
        kind: ObstacleKind::Hurdle,
        offset: 0,
    },
    WavePiece {
        wave: 1,
        kind: ObstacleKind::Beam,
        offset: 0,
    },
    WavePiece {
        wave: 2,
        kind: ObstacleKind::Drone,
        offset: 0,
    },
    WavePiece {
        wave: 3,
        kind: ObstacleKind::Brute,
        offset: 0,
    },
    WavePiece {
        wave: 4,
        kind: ObstacleKind::Hurdle,
        offset: 0,
    },
    WavePiece {
        wave: 4,
        kind: ObstacleKind::Drone,
        offset: 600,
    },
    WavePiece {
        wave: 5,
        kind: ObstacleKind::Beam,
        offset: 0,
    },
    WavePiece {
        wave: 5,
        kind: ObstacleKind::Hurdle,
        offset: 900,
    },
    WavePiece {
        wave: 6,
        kind: ObstacleKind::Hurdle,
        offset: 0,
    },
    WavePiece {
        wave: 6,
        kind: ObstacleKind::Brute,
        offset: 0,
    },
    WavePiece {
        wave: 7,
        kind: ObstacleKind::Drone,
        offset: 0,
    },
    WavePiece {
        wave: 7,
        kind: ObstacleKind::Beam,
        offset: 700,
    },
    WavePiece {
        wave: 8,
        kind: ObstacleKind::Hurdle,
        offset: 0,
    },
    WavePiece {
        wave: 8,
        kind: ObstacleKind::Beam,
        offset: 900,
    },
    WavePiece {
        wave: 8,
        kind: ObstacleKind::Drone,
        offset: 1700,
    },
    WavePiece {
        wave: 9,
        kind: ObstacleKind::Beam,
        offset: 0,
    },
    WavePiece {
        wave: 9,
        kind: ObstacleKind::Drone,
        offset: 700,
    },
    WavePiece {
        wave: 9,
        kind: ObstacleKind::Brute,
        offset: 0,
    },
];

/// The player's left edge, which never moves.
const PLAYER_X: i32 = 480;

/// The player's width.
const PLAYER_WIDTH: i32 = 80;

/// The player's height on its feet.
const PLAYER_HEIGHT: i32 = 160;

/// The player's height in a slide.
const SLIDING_HEIGHT: i32 = 70;

/// Upward speed at the start of a jump; gravity takes it to an apex of 240 in 15 ticks.
const JUMP_VELOCITY: i32 = 30;

/// Speed lost on every tick in the air.
const GRAVITY: i32 = 2;

/// Downward speed that a slide in the air snaps to, so the player lands sooner.
const FAST_FALL_VELOCITY: i32 = 24;

/// Ticks a slide lasts.
const SLIDE_DURATION: i32 = 36;

/// Ticks a shot keeps the player's arms.
const SHOOT_DURATION: i32 = 12;

/// Ticks a kick keeps them.
const KICK_DURATION: i32 = 16;

/// Altitude of a shot above the player's feet.
const MUZZLE_HEIGHT: i32 = 100;

/// Altitude of a shot in a slide.
const SLIDING_MUZZLE_HEIGHT: i32 = 40;

/// A shot's width.
const PROJECTILE_WIDTH: i32 = 24;

/// A shot's height.
const PROJECTILE_HEIGHT: i32 = 12;

/// A brute's width, which it starts behind the view by.
const BRUTE_WIDTH: i32 = 100;

/// World units a brute gains on the player per tick.
const BRUTE_SPEED: i32 = 8;

/// World units a drone flies per tick, on top of the scroll speed.
const DRONE_SPEED: i32 = 3;

/// How far behind the player a kick reaches.
const KICK_REACH: i32 = 70;

/// How high above the player's feet a kick reaches.
const KICK_HEIGHT: i32 = 120;

/// World units a shot flies per tick.
const PROJECTILE_SPEED: i32 = 48;

/// Obstacles this far past the left edge are dropped.
const REMOVE_MARGIN: i32 = 200;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    /// World units per tick at the start.
    pub base_speed: i32,
    pub max_speed: i32,
    /// Speed added per level.
    pub speed_step: i32,
    /// Distance per level; speed, spawn gap and wave size change once per level.
    pub level_distance: i32,
    /// Distance between waves of obstacles at the start.
    pub base_spawn_gap: i32,
    pub min_spawn_gap: i32,
    /// Spawn gap removed per level.
    pub spawn_gap_step: i32,
    /// Most obstacles in one wave.
    pub max_wave_size: i32,
    /// Levels between each increase of the wave size.
    pub levels_per_wave_size: i32,
    /// Ticks an action waits for its chance to run, so quick key sequences aren't lost.
    pub action_buffer_ticks: i32,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            base_speed: 15,
            max_speed: 36,
            speed_step: 1,
            level_distance: 3000,
            base_spawn_gap: 1400,
            min_spawn_gap: 500,
            spawn_gap_step: 40,
            max_wave_size: 3,
            levels_per_wave_size: 8,
            action_buffer_ticks: 8,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Ready,
    Playing,
    Paused,
    Lost,
}

/// What the player can do.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Jump,
    Slide,
    Shoot,
    Kick,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ObstacleKind {
    Hurdle,
    Beam,
    Drone,
    Brute,
}

/// What the player's legs do.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Movement {
    Running,
    Jumping,
    Falling,
    Sliding,
}

/// What the player's arms do.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Attack {
    None,
    Shooting,
    Kicking,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Obstacle {
    pub id: i32,
    pub kind: ObstacleKind,
    /// Its hit box; y is the altitude of its bottom edge.
    pub body: Rect,
    pub defeated: bool,
    /// Ticks since it spawned or was defeated; drives animation.
    pub ticks: i32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Projectile {
    pub id: i32,
    /// Its hit box; y is the altitude of its bottom edge.
    pub body: Rect,
}

/// An action that could not run yet, retried each tick until it runs or expires.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct BufferedAction {
    pub action: Action,
    pub ticks_left: i32,
}

/// One obstacle of a wave.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct WavePiece {
    /// The number of its wave.
    pub wave: i32,
    pub kind: ObstacleKind,
    /// Distance into the wave: further ahead for obstacles ahead, further back for chasers.
    pub offset: i32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Jump,
    Land,
    Slide,
    Shoot {
        projectile_id: i32,
    },
    Kick,
    Defeat {
        obstacle_id: i32,
        kind: ObstacleKind,
    },
    Spawn {
        obstacle_id: i32,
        kind: ObstacleKind,
    },
    Die {
        cause: ObstacleKind,
    },
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub options: Options,
    pub status: Status,
    /// World units scrolled so far.
    pub distance: i32,
    /// Distance at which the next wave spawns.
    pub next_wave_distance: i32,
    /// How high the player's feet are.
    pub altitude: i32,
    /// The player's vertical speed; positive is up.
    pub velocity: i32,
    pub movement: Movement,
    /// Ticks since `movement` last changed; drives animation.
    pub movement_ticks: i32,
    pub slide_ticks_left: i32,
    pub attack: Attack,
    /// Ticks since `attack` started.
    pub attack_ticks: i32,
    pub obstacles: Vec<Obstacle>,
    pub projectiles: Vec<Projectile>,
    pub buffered_actions: Vec<BufferedAction>,
    /// Obstacles shot or kicked so far.
    pub defeated: i32,
    /// What hit the player.
    pub death_cause: Option<ObstacleKind>,
    /// Ticks since the player was hit; drives the death animation.
    pub death_ticks: i32,
    pub next_id: i32,
}

impl GameState {
    /// A game that waits for its first action.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn new(options: Options) -> Self {
        assert!(options.base_speed >= 1, "base speed must be at least 1");
        assert!(
            options.max_speed >= options.base_speed,
            "max speed must be at least the base speed"
        );
        assert!(
            options.level_distance >= 1,
            "level distance must be at least 1"
        );
        assert!(
            options.min_spawn_gap <= options.base_spawn_gap,
            "min spawn gap must be at most the base spawn gap"
        );
        assert!(
            (1..=LARGEST_WAVE_SIZE).contains(&options.max_wave_size),
            "max wave size must be between 1 and {LARGEST_WAVE_SIZE}"
        );
        assert!(
            options.levels_per_wave_size >= 1,
            "levels per wave size must be at least 1"
        );
        Self::ready_game(options)
    }

    /// The state every game starts from.
    fn ready_game(options: Options) -> Self {
        Self {
            options,
            status: Status::Ready,
            distance: 0,
            next_wave_distance: options.base_spawn_gap,
            altitude: 0,
            velocity: 0,
            movement: Movement::Running,
            movement_ticks: 0,
            slide_ticks_left: 0,
            attack: Attack::None,
            attack_ticks: 0,
            obstacles: Vec::new(),
            projectiles: Vec::new(),
            buffered_actions: Vec::new(),
            defeated: 0,
            death_cause: None,
            death_ticks: 0,
            next_id: 1,
        }
    }

    /// Starts a game that is ready.
    pub fn start(&mut self) {
        if self.status == Status::Ready {
            self.status = Status::Playing;
        }
    }

    /// Pauses a game that is being played, or resumes a paused one.
    pub fn toggle_pause(&mut self) {
        if self.status == Status::Playing {
            self.status = Status::Paused;
        } else if self.status == Status::Paused {
            self.status = Status::Playing;
        }
    }

    /// Points for the distance run and for each defeated obstacle.
    #[must_use]
    pub fn score(&self) -> i32 {
        self.distance / DISTANCE_PER_POINT + self.defeated * POINTS_PER_DEFEAT
    }

    /// The level of difficulty: one per `level distance` run.
    #[must_use]
    pub fn level(&self) -> i32 {
        self.distance / self.options.level_distance
    }

    /// World units scrolled per tick; rises each level up to `max speed`.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn speed(&self) -> i32 {
        i32::try_from(ramped_number(
            i64::from(self.options.base_speed),
            i64::from(self.options.max_speed),
            i64::from(self.options.speed_step),
            i64::from(self.level()),
        ))
        .expect("the number fits in an i32")
    }

    /// Distance between waves; shrinks each level down to `min spawn gap`.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn spawn_gap(&self) -> i32 {
        i32::try_from(ramped_number(
            i64::from(self.options.base_spawn_gap),
            i64::from(self.options.min_spawn_gap),
            -i64::from(self.options.spawn_gap_step),
            i64::from(self.level()),
        ))
        .expect("the number fits in an i32")
    }

    /// Most obstacles in the next wave; grows every `levels per wave size` levels up to
    /// `max wave size`.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn wave_size(&self) -> i32 {
        i32::try_from(ramped_number(
            1,
            i64::from(self.options.max_wave_size),
            1,
            i64::from(self.level() / self.options.levels_per_wave_size),
        ))
        .expect("the number fits in an i32")
    }

    /// The pieces of the wave numbered `picked`.
    fn picked_pieces(picked: i32) -> Vec<WavePiece> {
        WAVE_PIECES
            .iter()
            .copied()
            .filter(|&piece| piece.wave == picked)
            .collect()
    }

    /// How many obstacles the wave numbered `picked` has.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn wave_length(picked: i32) -> i32 {
        let pieces = Self::picked_pieces(picked);
        i32::try_from(pieces.len()).expect("the number fits in an i32")
    }

    /// Brings one obstacle of a wave to the edge of the view it comes from.
    fn spawn_obstacle(&mut self, piece: WavePiece) -> Vec<Event> {
        let mut events = Vec::new();
        let body = Self::obstacle_body(piece.kind, Self::start_x(piece));
        self.obstacles.push(Obstacle {
            id: self.next_id,
            kind: piece.kind,
            body,
            defeated: false,
            ticks: 0,
        });
        events.push(Event::Spawn {
            obstacle_id: self.next_id,
            kind: piece.kind,
        });
        self.next_id += 1;
        events
    }

    /// Brings the next wave once the distance reaches it: a random one no bigger than the wave size.
    /// The gap to the one after it is measured from the wave's last obstacle.
    fn spawn_wave(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.distance < self.next_wave_distance {
            return events;
        }
        let most = self.wave_size();
        let fitting: Vec<_> = (0..WAVE_COUNT)
            .filter(|&wave| Self::wave_length(wave) <= most)
            .collect();
        let picked = random_item(&fitting, random).copied();
        let Some(picked) = picked else {
            return events;
        };
        let reach = self.distance + self.spawn_gap();
        for &piece in &Self::picked_pieces(picked) {
            events.extend(self.spawn_obstacle(piece));
            self.next_wave_distance = self.next_wave_distance.max(reach + piece.offset);
        }
        events
    }

    /// Whether the player is off the ground.
    #[must_use]
    pub fn is_airborne(&self) -> bool {
        self.altitude > 0 || self.velocity > 0
    }

    /// The player's hit box, lower in a slide.
    #[must_use]
    pub fn player_body(&self) -> Rect {
        let tall = if self.movement == Movement::Sliding {
            SLIDING_HEIGHT
        } else {
            PLAYER_HEIGHT
        };
        Rect {
            x: PLAYER_X,
            y: self.altitude,
            width: PLAYER_WIDTH,
            height: tall,
        }
    }

    /// Changes what the legs do and starts its animation over.
    fn take_up(&mut self, next: Movement) {
        if self.movement == next {
            return;
        }
        self.movement = next;
        self.movement_ticks = 0;
    }

    /// One tick of a jump or a fall.
    fn step_air(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.altitude += self.velocity;
        if self.altitude <= 0 {
            self.altitude = 0;
            self.velocity = 0;
            self.take_up(Movement::Running);
            events.push(Event::Land);
            return events;
        }
        self.velocity -= GRAVITY;
        if self.velocity > 0 {
            self.take_up(Movement::Jumping);
        }
        if self.velocity <= 0 {
            self.take_up(Movement::Falling);
        }
        events
    }

    /// One tick of a slide.
    fn step_slide(&mut self) {
        if self.movement != Movement::Sliding {
            return;
        }
        self.slide_ticks_left -= 1;
        if self.slide_ticks_left == 0 {
            self.take_up(Movement::Running);
        }
    }

    /// One tick of a shot or a kick.
    fn step_attack(&mut self) {
        if self.attack == Attack::None {
            return;
        }
        self.attack_ticks += 1;
        let duration = if self.attack == Attack::Shooting {
            SHOOT_DURATION
        } else {
            KICK_DURATION
        };
        if self.attack_ticks < duration {
            return;
        }
        self.attack = Attack::None;
        self.attack_ticks = 0;
    }

    /// Advances the player's physics and timers by one tick.
    fn step_player(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.movement_ticks += 1;
        if self.is_airborne() {
            events.extend(self.step_air());
        } else {
            self.step_slide();
        }
        self.step_attack();
        events
    }

    /// Whether the player can do an action now: jump and slide on the ground, and attack when no other
    /// attack is running.
    fn is_possible(&self, action: Action) -> bool {
        if matches!(action, Action::Jump | Action::Slide) {
            return !self.is_airborne();
        }
        self.attack == Attack::None
    }

    /// Leaves the ground, also out of a slide.
    fn start_jump(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.velocity = JUMP_VELOCITY;
        self.slide_ticks_left = 0;
        self.take_up(Movement::Jumping);
        events.push(Event::Jump);
        events
    }

    /// Starts a slide, or makes the one that is running last.
    fn start_slide(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.slide_ticks_left = SLIDE_DURATION;
        self.take_up(Movement::Sliding);
        events.push(Event::Slide);
        events
    }

    /// Fires a shot from in front of the player.
    fn start_shot(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.attack = Attack::Shooting;
        self.attack_ticks = 0;
        let muzzle = if self.movement == Movement::Sliding {
            SLIDING_MUZZLE_HEIGHT
        } else {
            MUZZLE_HEIGHT
        };
        let body = Rect {
            x: PLAYER_X + PLAYER_WIDTH,
            y: self.altitude + muzzle,
            width: PROJECTILE_WIDTH,
            height: PROJECTILE_HEIGHT,
        };
        self.projectiles.push(Projectile {
            id: self.next_id,
            body,
        });
        events.push(Event::Shoot {
            projectile_id: self.next_id,
        });
        self.next_id += 1;
        events
    }

    /// Kicks at what is behind the player.
    fn start_kick(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.attack = Attack::Kicking;
        self.attack_ticks = 0;
        events.push(Event::Kick);
        events
    }

    /// Does an action that is possible.
    fn perform(&mut self, action: Action) -> Vec<Event> {
        let mut events = Vec::new();
        if action == Action::Jump {
            events.extend(self.start_jump());
        } else if action == Action::Slide {
            events.extend(self.start_slide());
        } else if action == Action::Shoot {
            events.extend(self.start_shot());
        } else {
            events.extend(self.start_kick());
        }
        events
    }

    /// Keeps one pending copy of an action, with a fresh timer.
    fn buffer_action(&mut self, action: Action) {
        let others: Vec<_> = self
            .buffered_actions
            .iter()
            .copied()
            .filter(|&waiting| waiting.action != action)
            .collect();
        self.buffered_actions = others;
        self.buffered_actions.push(BufferedAction {
            action,
            ticks_left: self.options.action_buffer_ticks,
        });
    }

    /// Does an action for the player: jump, slide, shoot or kick. One that cannot run yet waits a few
    /// ticks for its chance, and a slide in the air also drops the player faster. An action while the
    /// game is ready starts it.
    pub fn act(&mut self, action: Action) -> Vec<Event> {
        let mut events = Vec::new();
        self.start();
        if self.status != Status::Playing {
            return events;
        }
        if self.is_possible(action) {
            events.extend(self.perform(action));
            return events;
        }
        if action == Action::Slide {
            self.velocity = self.velocity.min(-FAST_FALL_VELOCITY);
        }
        self.buffer_action(action);
        events
    }

    /// Does the waiting actions that have become possible and drops the ones whose time is up.
    fn retry_actions(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        let waiting_actions = self.buffered_actions.clone();
        self.buffered_actions = Vec::new();
        for &waiting in &waiting_actions {
            if self.is_possible(waiting.action) {
                events.extend(self.perform(waiting.action));
            } else if waiting.ticks_left > 1 {
                let left = waiting.ticks_left - 1;
                self.buffered_actions.push(BufferedAction {
                    ticks_left: left,
                    ..waiting
                });
            }
        }
        events
    }

    /// The hit box of an obstacle of the kind whose left edge is at `x`.
    #[must_use]
    pub fn obstacle_body(kind: ObstacleKind, x: i32) -> Rect {
        if kind == ObstacleKind::Hurdle {
            return Rect {
                x,
                y: 0,
                width: 60,
                height: 80,
            };
        }
        if kind == ObstacleKind::Beam {
            return Rect {
                x,
                y: 110,
                width: 140,
                height: 890,
            };
        }
        if kind == ObstacleKind::Drone {
            return Rect {
                x,
                y: 60,
                width: 90,
                height: 200,
            };
        }
        Rect {
            x,
            y: 0,
            width: BRUTE_WIDTH,
            height: 260,
        }
    }

    /// Where an obstacle of a wave starts: ahead of the view, or behind it for a brute.
    fn start_x(piece: WavePiece) -> i32 {
        if piece.kind == ObstacleKind::Brute {
            return -BRUTE_WIDTH - piece.offset;
        }
        VIEW_WIDTH + piece.offset
    }

    /// How far an obstacle moves in one tick as the world scrolls by `pace`: defeated ones and ones
    /// ahead go left, and a brute closes in from behind.
    fn obstacle_step(obstacle: Obstacle, pace: i32) -> i32 {
        if obstacle.defeated {
            return -pace;
        }
        if obstacle.kind == ObstacleKind::Brute {
            return BRUTE_SPEED;
        }
        if obstacle.kind == ObstacleKind::Drone {
            return -pace - DRONE_SPEED;
        }
        -pace
    }

    /// A hit box moved along x.
    fn moved_body(body: Rect, step: i32) -> Rect {
        Rect {
            x: body.x + step,
            ..body
        }
    }

    /// An obstacle one tick later.
    fn moved_obstacle(obstacle: Obstacle, pace: i32) -> Obstacle {
        let step = Self::obstacle_step(obstacle, pace);
        let body = Self::moved_body(obstacle.body, step);
        Obstacle {
            body,
            ticks: obstacle.ticks + 1,
            ..obstacle
        }
    }

    /// A shot one tick later.
    fn moved_projectile(projectile: Projectile) -> Projectile {
        let body = Self::moved_body(projectile.body, PROJECTILE_SPEED);
        Projectile { body, ..projectile }
    }

    /// Moves the world, the obstacles and the shots by one tick.
    fn scroll(&mut self) {
        let pace = self.speed();
        self.distance += pace;
        self.obstacles = self
            .obstacles
            .iter()
            .copied()
            .map(|obstacle| Self::moved_obstacle(obstacle, pace))
            .collect();
        self.projectiles = self
            .projectiles
            .iter()
            .copied()
            .map(Self::moved_projectile)
            .collect();
    }

    /// What a kick hits: the area behind the player and half of the player's own.
    fn kick_area(&self) -> Rect {
        Rect {
            x: PLAYER_X - KICK_REACH,
            y: self.altitude,
            width: KICK_REACH + PLAYER_WIDTH / 2,
            height: KICK_HEIGHT,
        }
    }

    /// Whether a shot touches a drone, or a kick a brute.
    fn is_struck(&self, obstacle: Obstacle) -> bool {
        if obstacle.defeated {
            return false;
        }
        if obstacle.kind == ObstacleKind::Brute {
            return self.attack == Attack::Kicking
                && is_rect_overlapping(self.kick_area(), obstacle.body);
        }
        if obstacle.kind != ObstacleKind::Drone {
            return false;
        }
        self.projectiles
            .iter()
            .copied()
            .any(|projectile| is_rect_overlapping(projectile.body, obstacle.body))
    }

    /// Whether a shot has hit none of `targets` and is still in the view.
    fn is_flying_on(projectile: Projectile, targets: &[Obstacle]) -> bool {
        if projectile.body.x > VIEW_WIDTH {
            return false;
        }
        !targets
            .iter()
            .copied()
            .any(|target| is_rect_overlapping(projectile.body, target.body))
    }

    /// Marks an obstacle as defeated.
    fn defeat(&mut self, target: Obstacle) -> Vec<Event> {
        let mut events = Vec::new();
        self.obstacles = self
            .obstacles
            .iter()
            .copied()
            .map(|obstacle| Self::fallen(obstacle, target.id))
            .collect();
        self.defeated += 1;
        events.push(Event::Defeat {
            obstacle_id: target.id,
            kind: target.kind,
        });
        events
    }

    /// The obstacle, defeated if it is the one called `target id`.
    fn fallen(obstacle: Obstacle, target_id: i32) -> Obstacle {
        if obstacle.id == target_id {
            return Obstacle {
                defeated: true,
                ticks: 0,
                ..obstacle
            };
        }
        obstacle
    }

    /// Defeats every drone a shot touches, with the shot, and every brute a kick reaches.
    fn strike_obstacles(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        let targets: Vec<_> = self
            .obstacles
            .iter()
            .copied()
            .filter(|&obstacle| self.is_struck(obstacle))
            .collect();
        self.projectiles
            .retain(|&projectile| Self::is_flying_on(projectile, &targets));
        for &target in &targets {
            events.extend(self.defeat(target));
        }
        events
    }

    /// Whether an obstacle is not yet well past the left edge. A brute that still chases always stays.
    fn is_staying(obstacle: Obstacle) -> bool {
        if obstacle.kind == ObstacleKind::Brute && !obstacle.defeated {
            return true;
        }
        obstacle.body.x + obstacle.body.width >= -REMOVE_MARGIN
    }

    /// Ends the game.
    fn die(&mut self, cause: ObstacleKind) -> Vec<Event> {
        let mut events = Vec::new();
        self.status = Status::Lost;
        self.death_cause = Some(cause);
        events.push(Event::Die { cause });
        events
    }

    /// Advances the game by one tick. While it is lost it only counts `death ticks`, so the host can time
    /// a death animation; in any other status but playing it does nothing.
    pub fn tick(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status == Status::Lost {
            self.death_ticks += 1;
        }
        if self.status != Status::Playing {
            return events;
        }
        events.extend(self.retry_actions());
        events.extend(self.step_player());
        self.scroll();
        events.extend(self.strike_obstacles());
        let runner = self.player_body();
        let hits: Vec<_> = self
            .obstacles
            .iter()
            .copied()
            .filter(|&obstacle| !obstacle.defeated && is_rect_overlapping(obstacle.body, runner))
            .collect();
        if !hits.is_empty() {
            events.extend(self.die(hits[0].kind));
            return events;
        }
        self.obstacles
            .retain(|&obstacle| Self::is_staying(obstacle));
        events.extend(self.spawn_wave(random));
        events
    }
}

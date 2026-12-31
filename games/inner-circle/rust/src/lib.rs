//! Steer a ball in a round arena, collect the spots and dodge the balls that bounce about. Tick-based,
//! pure and UI-agnostic: the host calls `tick` 60 times a second, says where to go with `steer` or
//! `head to`, and renders the resulting state. Places are vectors on a square view that the arena
//! fills, counted from its top left corner with y growing downward; speeds are view units per tick.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::math::geometry::{
    bounced_vector, limited_vector, random_vector, scaled_vector, vector_difference, vector_length,
    vector_sum,
};
use hyway_core::math::ramp::ramped_number;
use hyway_core::math::random::retried_result;

pub use hyway_core::math::geometry::Vector;
pub use hyway_core::math::random::Rng;

/// How often the host calls `tick`.
pub const TICKS_PER_SECOND: usize = 60;

/// How far the arena reaches from its middle. The view is twice as wide and as high.
pub const ARENA_RADIUS: f64 = 500.0;

/// The size of the player's ball.
pub const PLAYER_RADIUS: f64 = 30.0;

/// The size of the balls to dodge.
pub const BALL_RADIUS: f64 = 28.0;

/// The size of a spot.
pub const SPOT_RADIUS: f64 = 16.0;

/// What a spot is worth as it turns up.
pub const MOST_WORTH: usize = 10;

/// How long a new ball stands still and harms nobody before it starts to move.
pub const ARRIVING_TICKS: usize = 60;

/// How much the player's speed can change in a tick.
const GRIP: f64 = 0.8;

/// The share of the way left that the player covers in a tick as it reaches the place it was sent to.
const BRAKING_SHARE: f64 = 0.12;

/// How long it takes a spot to lose one of its worth, down to 1.
const TICKS_PER_WORTH: usize = 30;

/// How far from the player spots and balls turn up.
const CLEAR_DISTANCE: f64 = 250.0;

/// How often a place that is clear of the player is looked for.
const PLACE_ATTEMPTS: usize = 30;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Options {
    /// The player's highest speed, in view units per tick.
    pub player_speed: f64,
    /// The first ball's speed, in view units per tick.
    pub ball_speed: f64,
    /// How much faster each new ball is than the one before.
    pub ball_speed_step: f64,
    /// Balls in a new game.
    pub starting_balls: usize,
    /// The most balls at once.
    pub max_balls: usize,
    /// Spots collected for each new ball.
    pub spots_per_ball: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            player_speed: 8.0,
            ball_speed: 4.0,
            ball_speed_step: 0.25,
            starting_balls: 2,
            max_balls: 10,
            spots_per_ball: 3,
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

/// One of the balls to dodge.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ball {
    pub id: usize,
    /// Its middle.
    pub at: Vector,
    /// How far it goes in a tick.
    pub velocity: Vector,
    /// Ticks since it came into the arena.
    pub ticks: usize,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Event {
    Collect { at: Vector, worth: usize },
    Arrive { ball_id: usize, at: Vector },
    Lose { ball_id: usize },
}

#[derive(Clone, Debug, PartialEq)]
pub struct GameState {
    pub options: Options,
    pub status: Status,
    /// The middle of the player's ball.
    pub player: Vector,
    /// How far the player goes in a tick.
    pub velocity: Vector,
    /// The way the player is steered, of length 0 when it is not.
    pub heading: Vector,
    /// Where the player was sent; nothing once it is steered.
    pub target: Option<Vector>,
    /// The middle of the spot to collect.
    pub spot: Vector,
    /// Ticks since the spot turned up.
    pub spot_ticks: usize,
    pub balls: Vec<Ball>,
    /// The speed of the next new ball.
    pub next_ball_speed: f64,
    /// Spots collected so far.
    pub collected: usize,
    pub score: usize,
    pub next_id: usize,
}

impl GameState {
    /// A game with the player in the middle, waiting for its first move.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> (Self, Vec<Event>) {
        let mut events = Vec::new();
        assert!(
            options.player_speed > 0.0,
            "player speed must be more than 0"
        );
        assert!(options.ball_speed > 0.0, "ball speed must be more than 0");
        assert!(
            options.ball_speed_step >= 0.0,
            "ball speed step must be at least 0"
        );
        assert!(
            options.max_balls >= options.starting_balls,
            "max balls must be at least the starting balls"
        );
        assert!(
            options.spots_per_ball >= 1,
            "spots per ball must be at least 1"
        );
        let still = Vector { x: 0.0, y: 0.0 };
        let mut state = Self {
            options,
            status: Status::Ready,
            player: Self::middle(),
            velocity: still,
            heading: still,
            target: None,
            spot: Self::middle(),
            spot_ticks: 0,
            balls: Vec::new(),
            next_ball_speed: options.ball_speed,
            collected: 0,
            score: 0,
            next_id: 1,
        };
        state.place_spot(random);
        for _ in 0..options.starting_balls {
            events.extend(state.add_ball(random));
        }
        (state, events)
    }

    /// Pauses a game that is being played, or resumes a paused one.
    pub fn toggle_pause(&mut self) {
        if self.status == Status::Playing {
            self.status = Status::Paused;
        } else if self.status == Status::Paused {
            self.status = Status::Playing;
        }
    }

    /// Ends the game.
    fn lose(&mut self, toucher: Ball) -> Vec<Event> {
        let mut events = Vec::new();
        self.status = Status::Lost;
        events.push(Event::Lose {
            ball_id: toucher.id,
        });
        events
    }

    /// Steers the player along `way` until it is steered otherwise, and no longer when its length is 0.
    /// Steering starts a new game, and forgets where the player was sent.
    pub fn steer(&mut self, way: Vector) {
        if self.status == Status::Lost {
            return;
        }
        self.heading = way;
        if vector_length(way) == 0.0 {
            return;
        }
        self.target = None;
        if self.status == Status::Ready {
            self.status = Status::Playing;
        }
    }

    /// Sends the player to a place. It starts a new game.
    pub fn head_to(&mut self, place: Vector) {
        if !matches!(self.status, Status::Ready | Status::Playing) {
            return;
        }
        self.target = Some(place);
        self.status = Status::Playing;
    }

    /// The velocity the player would have if it could change at once.
    fn wanted_velocity(&self) -> Vector {
        let steered = scaled_vector(self.heading, self.options.player_speed);
        let Some(target) = self.target else {
            return limited_vector(steered, self.options.player_speed);
        };
        let way_left = vector_difference(target, self.player);
        let braked = scaled_vector(way_left, BRAKING_SHARE);
        limited_vector(braked, self.options.player_speed)
    }

    /// Moves the player by a tick, as fast as its grip and the arena let it.
    fn move_player(&mut self) {
        let wanted_change = vector_difference(self.wanted_velocity(), self.velocity);
        let change = limited_vector(wanted_change, GRIP);
        self.velocity = vector_sum(self.velocity, change);
        let next_place = vector_sum(self.player, self.velocity);
        self.player = Self::kept_place(next_place, PLAYER_RADIUS);
    }

    /// A random place in the arena for something of a size, nothing when it is too near the player.
    fn tried_place(&self, radius: f64, random: &mut impl Rng) -> Option<Vector> {
        let offset = random_vector(ARENA_RADIUS - radius, random);
        let place = vector_sum(Self::middle(), offset);
        let way_there = vector_difference(place, self.player);
        if vector_length(way_there) < CLEAR_DISTANCE {
            return None;
        }
        Some(place)
    }

    /// A random place that is clear of the player, or the middle when none turns up.
    fn free_place(&self, radius: f64, random: &mut impl Rng) -> Vector {
        let place = retried_result(PLACE_ATTEMPTS, || self.tried_place(radius, random));
        let Some(place) = place else {
            return Self::middle();
        };
        place
    }

    /// Puts a new spot in the arena.
    fn place_spot(&mut self, random: &mut impl Rng) {
        self.spot = self.free_place(SPOT_RADIUS, random);
        self.spot_ticks = 0;
    }

    /// What the spot is worth now.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn worth(&self) -> usize {
        usize::try_from(ramped_number(
            i64::try_from(MOST_WORTH).expect("the number fits in an i64"),
            1,
            -1,
            i64::try_from(self.spot_ticks / TICKS_PER_WORTH).expect("the number fits in an i64"),
        ))
        .expect("the number fits in a usize")
    }

    /// Collects the spot when the player touches it.
    fn collect_spot(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let way_there = vector_difference(self.spot, self.player);
        if vector_length(way_there) >= PLAYER_RADIUS + SPOT_RADIUS {
            return events;
        }
        events.push(Event::Collect {
            at: self.spot,
            worth: self.worth(),
        });
        self.score += self.worth();
        self.collected += 1;
        self.place_spot(random);
        if self.balls.len() >= self.options.max_balls {
            return events;
        }
        if self.collected.is_multiple_of(self.options.spots_per_ball) {
            events.extend(self.add_ball(random));
        }
        events
    }

    /// The middle of the arena.
    #[must_use]
    pub fn middle() -> Vector {
        Vector {
            x: ARENA_RADIUS,
            y: ARENA_RADIUS,
        }
    }

    /// Brings a ball into the arena, clear of the player, a little faster than the last.
    fn add_ball(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let place = self.free_place(BALL_RADIUS, random);
        let way_there = vector_difference(self.player, place);
        let speed = limited_vector(way_there, self.next_ball_speed);
        self.balls.push(Ball {
            id: self.next_id,
            at: place,
            velocity: speed,
            ticks: 0,
        });
        events.push(Event::Arrive {
            ball_id: self.next_id,
            at: place,
        });
        self.next_ball_speed += self.options.ball_speed_step;
        self.next_id += 1;
        events
    }

    /// The place nearest to `place` where something of a size is whole in the arena.
    fn kept_place(place: Vector, radius: f64) -> Vector {
        let offset = vector_difference(place, Self::middle());
        let kept_offset = limited_vector(offset, ARENA_RADIUS - radius);
        vector_sum(Self::middle(), kept_offset)
    }

    /// Whether a ball has stood still for long enough.
    fn is_moving(ball: Ball) -> bool {
        ball.ticks >= ARRIVING_TICKS
    }

    /// Whether two balls touch, of which the other is another one that moves.
    fn is_meeting(ball: Ball, other: Ball) -> bool {
        if other.id == ball.id || !Self::is_moving(other) {
            return false;
        }
        let way_there = vector_difference(ball.at, other.at);
        vector_length(way_there) < BALL_RADIUS + BALL_RADIUS
    }

    /// A ball's velocity after the wall and the first other ball it touches.
    fn bounced_velocity(&self, ball: Ball) -> Vector {
        let inward = vector_difference(Self::middle(), ball.at);
        let is_at_wall = vector_length(inward) >= ARENA_RADIUS - BALL_RADIUS;
        let held_in = bounced_vector(ball.velocity, inward);
        let off_wall = if is_at_wall { held_in } else { ball.velocity };
        let met: Vec<_> = self
            .balls
            .iter()
            .copied()
            .filter(|&other| Self::is_meeting(ball, other))
            .collect();
        if met.is_empty() {
            return off_wall;
        }
        let apart = vector_difference(ball.at, met[0].at);
        bounced_vector(off_wall, apart)
    }

    /// A ball one tick later.
    fn moved_ball(&self, ball: Ball) -> Ball {
        if !Self::is_moving(ball) {
            return Ball {
                ticks: ball.ticks + 1,
                ..ball
            };
        }
        let speed = self.bounced_velocity(ball);
        let next_place = vector_sum(ball.at, speed);
        let at = Self::kept_place(next_place, BALL_RADIUS);
        Ball {
            at,
            velocity: speed,
            ticks: ball.ticks + 1,
            ..ball
        }
    }

    /// Whether a ball that moves touches the player.
    fn is_touching_player(&self, ball: Ball) -> bool {
        if !Self::is_moving(ball) {
            return false;
        }
        let way_there = vector_difference(ball.at, self.player);
        vector_length(way_there) < BALL_RADIUS + PLAYER_RADIUS
    }

    /// Advances the game by one tick; in any status but playing it does nothing.
    pub fn tick(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status != Status::Playing {
            return events;
        }
        self.move_player();
        self.balls = self
            .balls
            .iter()
            .copied()
            .map(|ball| self.moved_ball(ball))
            .collect();
        self.spot_ticks += 1;
        let touchers: Vec<_> = self
            .balls
            .iter()
            .copied()
            .filter(|&ball| self.is_touching_player(ball))
            .collect();
        if !touchers.is_empty() {
            events.extend(self.lose(touchers[0]));
            return events;
        }
        events.extend(self.collect_spot(random));
        events
    }
}

//! Snake game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
//! on its own timer (see `tick interval ms`) and renders the resulting state.

#[cfg(feature = "wasm")]
pub mod wasm;

use std::collections::VecDeque;

use hyway_core::data_structures::arrays::{random_item, unoccupied_indices};
use hyway_core::data_structures::grids::{is_point_in_grid, stepped_point, wrapped_point};
use hyway_core::math::geometry::is_direction_queueable;
use hyway_core::math::ramp::ramped_number;

pub use hyway_core::data_structures::grids::GridPoint as Point;
pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::Rng;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    pub width: i32,
    pub height: i32,
    /// Wrap around edges instead of dying on walls.
    pub wrap: bool,
    pub initial_length: i32,
    pub points_per_food: u32,
    /// Max queued direction inputs, so quick key sequences aren't lost.
    pub input_buffer: usize,
    pub base_interval_ms: u32,
    pub min_interval_ms: u32,
    /// Interval reduction per food eaten.
    pub speedup_ms: u32,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            width: 20,
            height: 20,
            wrap: false,
            initial_length: 3,
            points_per_food: 10,
            input_buffer: 2,
            base_interval_ms: 140,
            min_interval_ms: 60,
            speedup_ms: 4,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Ready,
    Playing,
    Paused,
    Won,
    Lost,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum DeathReason {
    Wall,
    SelfCollision,
}

/// What a transition reports, for the renderer to animate.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Move { head: Point, tail: Option<Point> },
    Eat { at: Point, score: u32 },
    SpawnFood { at: Point },
    Die { reason: DeathReason },
    Win,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub options: Options,
    /// Head first.
    pub snake: VecDeque<Point>,
    pub direction: Direction,
    /// Pending turns, applied one per tick.
    pub input_queue: VecDeque<Direction>,
    pub food: Option<Point>,
    pub score: u32,
    pub food_eaten: u32,
    pub status: Status,
    pub death_reason: Option<DeathReason>,
}

impl GameState {
    /// Creates a game in the "ready" status; call `start` (or `set direction`) to begin.
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> (Self, Vec<Event>) {
        let mut events = Vec::new();
        let row = options.height / 2;
        let middle = options.width / 2 + options.initial_length / 2;
        let head_column = (options.width - 1).min(middle);
        let mut state = Self {
            options,
            snake: (0..options.initial_length)
                .map(|offset| Point {
                    x: head_column - offset,
                    y: row,
                })
                .collect(),
            direction: Direction::Right,
            input_queue: VecDeque::new(),
            food: None,
            score: 0,
            food_eaten: 0,
            status: Status::Ready,
            death_reason: None,
        };
        let spot = state.place_food(random);
        let Some(spot) = spot else {
            return (state, events);
        };
        state.food = Some(spot);
        events.push(Event::SpawnFood { at: spot });
        (state, events)
    }

    pub fn start(&mut self) {
        if self.status == Status::Ready {
            self.status = Status::Playing;
        }
    }

    pub fn toggle_pause(&mut self) {
        if self.status == Status::Playing {
            self.status = Status::Paused;
        } else if self.status == Status::Paused {
            self.status = Status::Playing;
        }
    }

    /// Takes the next queued direction, if any, as the direction of travel.
    fn take_queued_direction(&mut self) {
        if self.input_queue.is_empty() {
            return;
        }
        self.direction = self.input_queue[0];
        self.input_queue.pop_front();
    }

    /// Where the head goes next, wrapped if the board wraps; nothing when it would leave the board.
    fn next_head(&self) -> Option<Point> {
        let stepped = stepped_point(self.snake[0], self.direction);
        if self.options.wrap {
            return Some(wrapped_point(
                stepped,
                self.options.width,
                self.options.height,
            ));
        }
        if is_point_in_grid(stepped, self.options.width, self.options.height) {
            return Some(stepped);
        }
        None
    }

    /// Advances the game one step. Does nothing unless the status is "playing".
    pub fn tick(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status != Status::Playing {
            return events;
        }
        self.take_queued_direction();
        let next = self.next_head();
        let Some(next) = next else {
            events.extend(self.die(DeathReason::Wall));
            return events;
        };
        let is_eating = self.food == Some(next);
        let body = if is_eating {
            self.snake.clone()
        } else {
            self.snake
                .iter()
                .take(self.snake.len() - 1)
                .copied()
                .collect()
        };
        if body.contains(&next) {
            events.extend(self.die(DeathReason::SelfCollision));
            return events;
        }
        let tail = if is_eating {
            None
        } else {
            Some(self.snake[self.snake.len() - 1])
        };
        self.snake = std::iter::once(next).chain(body).collect();
        events.push(Event::Move { head: next, tail });
        if is_eating {
            events.extend(self.eat(random));
        }
        events
    }

    /// Queue a direction change. Reversals and repeats (relative to the last
    /// queued direction) are ignored. Input while "ready" also starts the game.
    pub fn set_direction(&mut self, turn: Direction) -> bool {
        if !matches!(self.status, Status::Ready | Status::Playing) {
            return false;
        }
        if !is_direction_queueable(
            &self.input_queue,
            self.direction,
            turn,
            self.options.input_buffer,
        ) {
            return false;
        }
        self.input_queue.push_back(turn);
        self.status = Status::Playing;
        true
    }

    /// Milliseconds between ticks; speeds up as food is eaten.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn tick_interval_ms(&self) -> u32 {
        u32::try_from(ramped_number(
            i64::from(self.options.base_interval_ms),
            i64::from(self.options.min_interval_ms),
            -i64::from(self.options.speedup_ms),
            i64::from(self.food_eaten),
        ))
        .expect("the number fits in a u32")
    }

    /// Cells the snake does not cover, row by row.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn empty_cells(&self) -> Vec<Point> {
        let occupied: Vec<_> = self
            .snake
            .iter()
            .copied()
            .map(|part| part.y * self.options.width + part.x)
            .collect();
        let free = unoccupied_indices(
            usize::try_from(self.options.width * self.options.height)
                .expect("the number fits in a usize"),
            occupied
                .iter()
                .map(|&item| usize::try_from(item).expect("the number fits in a usize"))
                .collect::<Vec<_>>(),
        );
        free.iter()
            .copied()
            .map(|index| Point {
                x: i32::try_from(index).expect("the number fits in an i32") % self.options.width,
                y: i32::try_from(index).expect("the number fits in an i32") / self.options.width,
            })
            .collect()
    }

    fn place_food(&self, random: &mut impl Rng) -> Option<Point> {
        random_item(&self.empty_cells(), random).copied()
    }

    /// Scores the food under the head and places the next one; the game is won when no cell is left.
    fn eat(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        self.score += self.options.points_per_food;
        self.food_eaten += 1;
        self.food = None;
        events.push(Event::Eat {
            at: self.snake[0],
            score: self.score,
        });
        let spot = self.place_food(random);
        let Some(spot) = spot else {
            self.status = Status::Won;
            events.push(Event::Win);
            return events;
        };
        self.food = Some(spot);
        events.push(Event::SpawnFood { at: spot });
        events
    }

    fn die(&mut self, reason: DeathReason) -> Vec<Event> {
        let mut events = Vec::new();
        self.status = Status::Lost;
        self.death_reason = Some(reason);
        events.push(Event::Die { reason });
        events
    }
}

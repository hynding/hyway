//! Snake game logic. Tick-based, pure and UI-agnostic: the host calls `tick`
//! on its own timer (see `tick_interval_ms`) and renders the resulting state.

#[cfg(feature = "wasm")]
pub mod wasm;

use std::collections::VecDeque;

use hyway_core::data_structures::arrays::{random_item, unoccupied_indices};
use hyway_core::data_structures::grids::{is_point_in_grid, stepped_point, wrapped_point};
use hyway_core::math::geometry::is_direction_queueable;
use hyway_core::math::ramp::ramped_number;

pub use hyway_core::data_structures::grids::GridPoint as Point;
pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::{Rng, SeededRng};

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

#[derive(Clone, Copy, Debug, PartialEq)]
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

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Event {
    Move { head: Point, tail: Option<Point> },
    Eat { at: Point, score: u32 },
    SpawnFood { at: Point },
    Die { reason: DeathReason },
    Win,
}

#[derive(Clone, Debug, PartialEq)]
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
    /// Creates a game in `Status::Ready`; call `start` (or `set_direction`) to begin.
    pub fn new(rng: &mut impl Rng, options: Options) -> (Self, Vec<Event>) {
        let y = options.height / 2;
        let head_x = (options.width - 1).min(options.width / 2 + options.initial_length / 2);
        let snake = (0..options.initial_length).map(|i| Point { x: head_x - i, y }).collect();
        let mut state = Self {
            options,
            snake,
            direction: Direction::Right,
            input_queue: VecDeque::new(),
            food: None,
            score: 0,
            food_eaten: 0,
            status: Status::Ready,
            death_reason: None,
        };
        let mut events = Vec::new();
        if let Some(at) = state.place_food(rng) {
            state.food = Some(at);
            events.push(Event::SpawnFood { at });
        }
        (state, events)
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

    /// Queue a direction change. Reversals and repeats (relative to the last
    /// queued direction) are ignored. Input while `Ready` also starts the game.
    pub fn set_direction(&mut self, dir: Direction) -> bool {
        if !matches!(self.status, Status::Ready | Status::Playing) {
            return false;
        }
        if !is_direction_queueable(&self.input_queue, self.direction, dir, self.options.input_buffer) {
            return false;
        }
        self.input_queue.push_back(dir);
        self.status = Status::Playing;
        true
    }

    /// Milliseconds between ticks; speeds up as food is eaten.
    pub fn tick_interval_ms(&self) -> u32 {
        let o = &self.options;
        ramped_number(
            o.base_interval_ms as i64,
            o.min_interval_ms as i64,
            -(o.speedup_ms as i64),
            self.food_eaten as i64,
        ) as u32
    }

    pub fn empty_cells(&self) -> Vec<Point> {
        let w = self.options.width;
        let occupied = self.snake.iter().map(|p| (p.y * w + p.x) as usize);
        unoccupied_indices((w * self.options.height) as usize, occupied)
            .into_iter()
            .map(|i| Point { x: i as i32 % w, y: i as i32 / w })
            .collect()
    }

    fn place_food(&self, rng: &mut impl Rng) -> Option<Point> {
        random_item(&self.empty_cells(), rng).copied()
    }

    /// Advances the game one step. No-op unless status is `Playing`.
    pub fn tick(&mut self, rng: &mut impl Rng) -> Vec<Event> {
        if self.status != Status::Playing {
            return Vec::new();
        }
        let direction = self.input_queue.pop_front().unwrap_or(self.direction);
        self.direction = direction;
        let o = self.options;
        let mut head = stepped_point(self.snake[0], direction);

        if o.wrap {
            head = wrapped_point(head, o.width, o.height);
        } else if !is_point_in_grid(head, o.width, o.height) {
            return self.die(DeathReason::Wall);
        }

        let eating = self.food == Some(head);
        // The tail vacates its cell this tick unless we are growing.
        let body_len = if eating { self.snake.len() } else { self.snake.len() - 1 };
        if self.snake.iter().take(body_len).any(|&p| p == head) {
            return self.die(DeathReason::SelfCollision);
        }

        let tail = if eating { None } else { self.snake.pop_back() };
        self.snake.push_front(head);
        let mut events = vec![Event::Move { head, tail }];

        if eating {
            self.score += o.points_per_food;
            self.food_eaten += 1;
            self.food = None;
            events.push(Event::Eat { at: head, score: self.score });
            match self.place_food(rng) {
                Some(at) => {
                    self.food = Some(at);
                    events.push(Event::SpawnFood { at });
                }
                None => {
                    self.status = Status::Won;
                    events.push(Event::Win);
                }
            }
        }
        events
    }

    fn die(&mut self, reason: DeathReason) -> Vec<Event> {
        self.status = Status::Lost;
        self.death_reason = Some(reason);
        vec![Event::Die { reason }]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fresh(options: Options) -> (GameState, SeededRng) {
        let mut rng = SeededRng::new(1);
        let (mut s, _) = GameState::new(&mut rng, options);
        s.start();
        (s, rng)
    }

    fn small() -> Options {
        Options { width: 8, height: 8, ..Options::default() }
    }

    fn pts(v: &[(i32, i32)]) -> VecDeque<Point> {
        v.iter().map(|&(x, y)| Point { x, y }).collect()
    }

    #[test]
    fn moves_forward() {
        let (mut s, mut rng) = fresh(small());
        let head = s.snake[0];
        s.tick(&mut rng);
        assert_eq!(s.snake[0], Point { x: head.x + 1, y: head.y });
        assert_eq!(s.snake.len(), 3);
    }

    #[test]
    fn idle_unless_playing() {
        let mut rng = SeededRng::new(1);
        let (mut s, _) = GameState::new(&mut rng, small());
        assert!(s.tick(&mut rng).is_empty());
        s.start();
        s.toggle_pause();
        assert!(s.tick(&mut rng).is_empty());
    }

    #[test]
    fn ignores_reversal_and_buffers_turns() {
        let (mut s, mut rng) = fresh(small());
        assert!(!s.set_direction(Direction::Left));
        assert!(s.set_direction(Direction::Up));
        assert!(s.set_direction(Direction::Left));
        assert!(!s.set_direction(Direction::Down));
        s.tick(&mut rng);
        assert_eq!(s.direction, Direction::Up);
        s.tick(&mut rng);
        assert_eq!(s.direction, Direction::Left);
    }

    #[test]
    fn eating_grows_and_scores() {
        let (mut s, mut rng) = fresh(small());
        let head = s.snake[0];
        s.food = Some(Point { x: head.x + 1, y: head.y });
        let before = s.tick_interval_ms();
        let events = s.tick(&mut rng);
        assert_eq!(s.snake.len(), 4);
        assert_eq!(s.score, 10);
        assert!(events.iter().any(|e| matches!(e, Event::Eat { .. })));
        assert!(!s.snake.contains(&s.food.unwrap()));
        assert!(s.tick_interval_ms() < before);
    }

    #[test]
    fn wall_kills_unless_wrapping() {
        let (mut s, mut rng) = fresh(small());
        for _ in 0..10 {
            s.tick(&mut rng);
        }
        assert_eq!(s.status, Status::Lost);
        assert_eq!(s.death_reason, Some(DeathReason::Wall));

        let (mut w, mut rng) = fresh(Options { wrap: true, ..small() });
        for _ in 0..10 {
            w.tick(&mut rng);
        }
        assert_eq!(w.status, Status::Playing);
    }

    #[test]
    fn self_collision_but_tail_cell_is_free() {
        let (mut s, mut rng) = fresh(small());
        s.snake = pts(&[(3, 3), (3, 4), (4, 4), (4, 3)]);
        s.food = Some(Point { x: 0, y: 0 });
        let mut longer = s.clone();
        longer.snake.push_back(Point { x: 5, y: 3 });
        s.tick(&mut rng);
        assert_eq!(s.status, Status::Playing);
        longer.tick(&mut rng);
        assert_eq!(longer.status, Status::Lost);
        assert_eq!(longer.death_reason, Some(DeathReason::SelfCollision));
    }

    #[test]
    fn wins_when_board_full() {
        let (mut s, mut rng) = fresh(Options { width: 4, height: 1, ..Options::default() });
        s.snake = pts(&[(2, 0), (1, 0), (0, 0)]);
        s.food = Some(Point { x: 3, y: 0 });
        s.tick(&mut rng);
        assert_eq!(s.status, Status::Won);
    }
}

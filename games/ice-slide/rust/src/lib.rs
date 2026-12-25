//! Ice slide: slide a piece across the ice until a rock or the edge stops it, and collect
//! every gem in as few slides as you can. Levels are generated from a seed and always solvable;
//! the solver gives each level its par. Pure and UI-agnostic: `slide` gives the events to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::random_subset;
use hyway_core::data_structures::grids::{
    is_point_in_grid, matching_points, open_path, random_walk, visiting_directions,
};
use hyway_core::math::random::retried_result;

pub use hyway_core::data_structures::grids::{GridPoint, WalkPlan};
pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::Rng;

/// The narrowest and shortest board.
pub const MIN_BOARD_LENGTH: usize = 4;

/// The widest and tallest board.
pub const MAX_BOARD_LENGTH: usize = 16;

/// The fewest gems a generated level has.
pub const MIN_GEMS: usize = 1;

/// The solver keeps one bit per gem, so its work can double with each.
pub const MAX_GEMS: usize = 12;

/// Random slides per gem when a level is made; gems go only where these slides passed.
const SLIDES_PER_GEM: usize = 3;

/// Levels tried before giving up on options that leave too little room to slide.
const GENERATION_ATTEMPTS: usize = 100;

/// How a level is generated.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    /// Columns, 4 to 16.
    pub width: usize,
    /// Rows, 4 to 16.
    pub height: usize,
    /// Rocks on the board, at most half of its cells.
    pub rocks: usize,
    /// Gems to collect, 1 to 12.
    pub gems: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            width: 8,
            height: 8,
            rocks: 10,
            gems: 5,
        }
    }
}

/// What one cell of the board shows.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Cell {
    Ice,
    Rock,
    Gem,
    Piece,
}

/// Whether the level is still being played.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
}

/// A level as it starts: where the rocks and gems are and where the piece begins.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Level {
    pub width: usize,
    pub height: usize,
    pub rocks: Vec<GridPoint>,
    pub gems: Vec<GridPoint>,
    pub start: GridPoint,
}

/// What a slide reports, for the renderer to animate.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Slide { from: GridPoint, to: GridPoint },
    Collect { at: GridPoint },
    Win,
}

/// A level and how far it has been played.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub level: Level,
    pub piece: GridPoint,
    /// The gems not collected yet, in the level's order.
    pub gems: Vec<GridPoint>,
    pub moves: u32,
    /// The fewest slides that solve the level from its start, if it can be solved.
    pub par: Option<usize>,
    pub status: Status,
}

impl GameState {
    /// One try at a level; nothing when the random slides passed fewer cells than there are gems.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn tried_level(options: Options, random: &mut impl Rng) -> Option<Level> {
        let width = options.width;
        let height = options.height;
        let cells: Vec<_> = (0..width * height)
            .map(|index| GridPoint {
                x: i32::try_from(index % width).expect("the number fits in an i32"),
                y: i32::try_from(index / width).expect("the number fits in an i32"),
            })
            .collect();
        let placed = random_subset(&cells, options.rocks + 1, random);
        let start = placed[0];
        let bare = Level {
            width,
            height,
            rocks: placed.iter().skip(1).copied().collect(),
            gems: Vec::new(),
            start,
        };
        let plan = WalkPlan {
            start,
            step_count: options.gems * SLIDES_PER_GEM,
        };
        let passed = random_walk(
            plan,
            |cell, direction| Self::slide_path(&bare, cell, direction),
            random,
        );
        if passed.len() < options.gems {
            return None;
        }
        let gems = random_subset(&passed, options.gems, random);
        Some(Level { gems, ..bare })
    }

    /// The level at its start, with its par worked out by the solver.
    fn start_level(level: Level) -> Self {
        let mut state = Self {
            piece: level.start,
            gems: level.gems.clone(),
            moves: 0,
            par: None,
            status: Status::Playing,
            level,
        };
        state.par = state.solution().map(|found| found.len());
        state
    }

    /// A new game on a level that can be solved.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> Self {
        assert!(
            (MIN_BOARD_LENGTH..=MAX_BOARD_LENGTH).contains(&options.width),
            "width must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            (MIN_BOARD_LENGTH..=MAX_BOARD_LENGTH).contains(&options.height),
            "height must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            (MIN_GEMS..=MAX_GEMS).contains(&options.gems),
            "gems must be between {MIN_GEMS} and {MAX_GEMS}"
        );
        assert!(
            options.rocks <= options.width * options.height / 2,
            "rocks must be at most half of the board"
        );
        let level = retried_result(GENERATION_ATTEMPTS, || Self::tried_level(options, random));
        let Some(level) = level else {
            panic!("could not generate a level with these options");
        };
        Self::start_level(level)
    }

    /// A game on the given rows of cells.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn from_grid(grid: &[Vec<Cell>]) -> Self {
        let pieces = matching_points(grid, |shown| shown == Cell::Piece);
        assert!(pieces.len() == 1, "the board must have one piece");
        let rocks = matching_points(grid, |shown| shown == Cell::Rock);
        let gems = matching_points(grid, |shown| shown == Cell::Gem);
        let level = Level {
            width: grid[0].len(),
            height: grid.len(),
            rocks,
            gems,
            start: pieces[0],
        };
        Self::start_level(level)
    }

    fn shown_cell(&self, point: GridPoint) -> Cell {
        if point == self.piece {
            return Cell::Piece;
        }
        if self.gems.contains(&point) {
            return Cell::Gem;
        }
        if self.level.rocks.contains(&point) {
            return Cell::Rock;
        }
        Cell::Ice
    }

    /// Rows of cells as the board shows them now.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn grid(&self) -> Vec<Vec<Cell>> {
        (0..self.level.height)
            .map(|y| {
                (0..self.level.width)
                    .map(|x| {
                        self.shown_cell(GridPoint {
                            x: i32::try_from(x).expect("the number fits in an i32"),
                            y: i32::try_from(y).expect("the number fits in an i32"),
                        })
                    })
                    .collect()
            })
            .collect()
    }

    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn is_clear(level: &Level, point: GridPoint) -> bool {
        is_point_in_grid(
            point,
            i32::try_from(level.width).expect("the number fits in an i32"),
            i32::try_from(level.height).expect("the number fits in an i32"),
        ) && !level.rocks.contains(&point)
    }

    /// The cells a piece passes on a slide, ending where it stops; gems never stop it. Empty when
    /// the first cell is already blocked.
    fn slide_path(level: &Level, place: GridPoint, direction: Direction) -> Vec<GridPoint> {
        open_path(place, direction, |point| Self::is_clear(level, point))
    }

    /// Slides the piece until a rock or the edge stops it, collecting every gem on the way.
    /// A blocked slide, or one after the level is won, changes nothing and costs no move.
    pub fn slide(&mut self, direction: Direction) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status == Status::Won {
            return events;
        }
        let path = Self::slide_path(&self.level, self.piece, direction);
        if path.is_empty() {
            return events;
        }
        let stopped = path[path.len() - 1];
        let collected: Vec<_> = path
            .iter()
            .copied()
            .filter(|&cell| self.gems.contains(&cell))
            .collect();
        events.push(Event::Slide {
            from: self.piece,
            to: stopped,
        });
        self.piece = stopped;
        self.moves += 1;
        self.gems.retain(|&gem| !collected.contains(&gem));
        for &cell in &collected {
            events.push(Event::Collect { at: cell });
        }
        if !collected.is_empty() && self.gems.is_empty() {
            self.status = Status::Won;
            events.push(Event::Win);
        }
        events
    }

    /// The same level from its start: the piece back where it began and every gem back in place.
    pub fn restart(&mut self) {
        self.piece = self.level.start;
        self.gems.clone_from(&self.level.gems);
        self.moves = 0;
        self.status = Status::Playing;
    }

    /// The fewest slides that collect every gem left, from where the piece is now; empty when none
    /// are left and nothing when they cannot all be collected.
    #[must_use]
    pub fn solution(&self) -> Option<Vec<Direction>> {
        visiting_directions(self.piece, &self.gems, |cell, direction| {
            Self::slide_path(&self.level, cell, direction)
        })
    }

    /// The first slide of the solution from here, if there is one.
    #[must_use]
    pub fn hint(&self) -> Option<Direction> {
        self.solution().and_then(|found| found.first().copied())
    }
}

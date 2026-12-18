#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "board sides are at most MAX_BOARD_LENGTH and on-board points are never negative"
)]

use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::geometry::Direction;
use hyway_core::math::random::Rng;

use crate::board::slide_path;
use crate::generating::generate_level;
use crate::{solving, Cell, Event, Level, Options, Status};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub level: Level,
    pub piece: GridPoint,
    /// The gems not collected yet, in the level's order.
    pub gems: Vec<GridPoint>,
    pub moves: u32,
    /// The fewest slides that solve the level from its start; `None` when it has no solution.
    pub par: Option<usize>,
    pub status: Status,
}

fn cells_of(grid: &[Vec<Cell>], kind: Cell) -> Vec<GridPoint> {
    (0..grid.len())
        .flat_map(|y| (0..grid[y].len()).map(move |x| (x, y)))
        .filter(|&(x, y)| grid[y][x] == kind)
        .map(|(x, y)| GridPoint {
            x: x as i32,
            y: y as i32,
        })
        .collect()
}

impl GameState {
    /// The level at its start, with its par worked out by the solver.
    fn start_level(level: Level) -> Self {
        let mut state = Self {
            piece: level.start,
            gems: level.gems.clone(),
            level,
            moves: 0,
            par: None,
            status: Status::Playing,
        };
        state.par = state.solve().map(|solution| solution.len());
        state
    }

    /// A new, solvable level.
    ///
    /// # Panics
    /// On invalid options, with the same messages as the TypeScript `RangeError`s.
    pub fn new(options: Options, rng: &mut impl Rng) -> Self {
        options.validate();
        Self::start_level(generate_level(options, rng))
    }

    /// A game on the given rows of cells.
    ///
    /// # Panics
    /// With "the board must have one piece" unless there is exactly one piece.
    pub fn from_grid(grid: &[Vec<Cell>]) -> Self {
        let pieces = cells_of(grid, Cell::Piece);
        assert!(pieces.len() == 1, "the board must have one piece");
        Self::start_level(Level {
            width: grid.first().map_or(0, Vec::len),
            height: grid.len(),
            rocks: cells_of(grid, Cell::Rock),
            gems: cells_of(grid, Cell::Gem),
            start: pieces[0],
        })
    }

    /// Rows of cells as the board shows them now.
    #[must_use]
    pub fn to_grid(&self) -> Vec<Vec<Cell>> {
        let mut grid = vec![vec![Cell::Ice; self.level.width]; self.level.height];
        let marks = [
            (self.level.rocks.as_slice(), Cell::Rock),
            (self.gems.as_slice(), Cell::Gem),
            (std::slice::from_ref(&self.piece), Cell::Piece),
        ];
        for (points, cell) in marks {
            for point in points {
                grid[point.y as usize][point.x as usize] = cell;
            }
        }
        grid
    }

    /// Slides the piece until a rock or the edge stops it, collecting every gem on the way. A
    /// blocked slide, or one after the level is won, changes nothing, costs no move and returns no
    /// events.
    pub fn slide(&mut self, direction: Direction) -> Vec<Event> {
        if self.status == Status::Won {
            return Vec::new();
        }
        let path = slide_path(&self.level, self.piece, direction);
        let Some(&to) = path.last() else {
            return Vec::new();
        };
        let collected: Vec<GridPoint> = path
            .into_iter()
            .filter(|point| self.gems.contains(point))
            .collect();
        self.gems.retain(|gem| !collected.contains(gem));
        let mut events = vec![Event::Slide {
            from: self.piece,
            to,
        }];
        events.extend(collected.iter().map(|&at| Event::Collect { at }));
        // A level with no gems to begin with is only for trying out slides, so it is never won.
        if !collected.is_empty() && self.gems.is_empty() {
            self.status = Status::Won;
            events.push(Event::Win);
        }
        self.piece = to;
        self.moves += 1;
        events
    }

    /// Puts the piece back where it began and every gem back in place.
    pub fn restart(&mut self) {
        self.piece = self.level.start;
        self.gems.clone_from(&self.level.gems);
        self.moves = 0;
        self.status = Status::Playing;
    }

    /// The fewest slides that collect every gem left, from where the piece is now; empty when none
    /// are left and `None` when they can't all be collected. Ties go to the direction first in
    /// `DIRECTIONS`.
    #[must_use]
    pub fn solve(&self) -> Option<Vec<Direction>> {
        solving::solve(&self.level, self.piece, &self.gems)
    }
}

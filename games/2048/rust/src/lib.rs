//! 2048: slide the tiles, merge equal ones and reach the target. Pure and UI-agnostic: a turn
//! gives the events to animate, and every tile keeps its id while it moves.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::{joined_pairs, random_unoccupied_index, sorted_items};
use hyway_core::data_structures::grids::{grid_item, is_grid_neighbour, matching_points};
use hyway_core::math::random::{random_boolean, random_integer};

pub use hyway_core::data_structures::grids::GridPoint;
pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::Rng;

/// What a spawned tile usually is.
pub const COMMON_VALUE: usize = 2;

/// What a spawned tile is with the probability `four chance`.
pub const RARE_VALUE: usize = 4;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Options {
    /// Rows and columns.
    pub size: usize,
    /// The tile that wins the game.
    pub target: usize,
    /// Probability that a spawned tile is a 4 instead of a 2.
    pub four_chance: f64,
    /// Tiles every game starts with.
    pub start_tiles: usize,
    /// Additional start tiles on top of `start tiles`.
    pub extra_start_tiles: usize,
    /// Whether the extra count is random, from none to all of `extra start tiles`.
    pub random_start_tiles: bool,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            size: 4,
            target: 2048,
            four_chance: 0.1,
            start_tiles: 2,
            extra_start_tiles: 0,
            random_start_tiles: false,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
    Lost,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tile {
    /// Stable across moves, so a UI can animate the same element.
    pub id: usize,
    pub value: usize,
    pub at: GridPoint,
}

/// What a turn reports, for the renderer to animate.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Move {
        id: usize,
        from: GridPoint,
        to: GridPoint,
    },
    Merge {
        first: usize,
        second: usize,
        into: usize,
        at: GridPoint,
        value: usize,
    },
    Spawn {
        id: usize,
        at: GridPoint,
        value: usize,
    },
}

#[derive(Clone, Debug, PartialEq)]
pub struct GameState {
    pub options: Options,
    pub tiles: Vec<Tile>,
    pub score: usize,
    /// The highest score of the games played in a row.
    pub best: usize,
    pub status: Status,
    /// Whether the target was reached and the player chose to go on.
    pub has_continued: bool,
    pub next_id: usize,
}

impl GameState {
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> (Self, Vec<Event>) {
        let mut events = Vec::new();
        let mut state = Self {
            options,
            tiles: Vec::new(),
            score: 0,
            best: 0,
            status: Status::Playing,
            has_continued: false,
            next_id: 1,
        };
        events.extend(state.add_start_tiles(random));
        (state, events)
    }

    /// Starts over with the same options; the best score and the ids already given are kept.
    pub fn play_again(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        self.tiles = Vec::new();
        self.score = 0;
        self.status = Status::Playing;
        self.has_continued = false;
        events.extend(self.add_start_tiles(random));
        events
    }

    /// A game on the given rows of values, where 0 is an empty cell.
    #[must_use]
    pub fn from_board(board: &[Vec<usize>], options: Options) -> Self {
        let mut state = Self {
            options: Options {
                size: board.len(),
                ..options
            },
            tiles: Vec::new(),
            score: 0,
            best: 0,
            status: Status::Playing,
            has_continued: false,
            next_id: 1,
        };
        let filled = matching_points(board, |value| value > 0);
        for &cell in &filled {
            let value = grid_item(board, cell);
            state.add_tile(value, cell);
        }
        state.update_status();
        state
    }

    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn add_start_tiles(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let extra = if self.options.random_start_tiles {
            random_integer(
                0,
                i64::try_from(self.options.extra_start_tiles).expect("the number fits in an i64"),
                random,
            )
        } else {
            i64::try_from(self.options.extra_start_tiles).expect("the number fits in an i64")
        };
        for _ in 0..self.options.start_tiles
            + usize::try_from(extra).expect("the number fits in a usize")
        {
            events.extend(self.spawn_tile(random));
        }
        self.update_status();
        events
    }

    fn add_tile(&mut self, value: usize, at: GridPoint) {
        let tile = Tile {
            id: self.next_id,
            value,
            at,
        };
        self.tiles.push(tile);
        self.next_id += 1;
    }

    /// Adds a 2 or a 4 on a random empty cell, if there is one.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn spawn_tile(&mut self, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let occupied = self.tiles.iter().copied().map(|tile| {
            tile.at.y * i32::try_from(self.options.size).expect("the number fits in an i32")
                + tile.at.x
        });
        let index = random_unoccupied_index(
            self.options.size * self.options.size,
            occupied.map(|item| usize::try_from(item).expect("the number fits in a usize")),
            random,
        );
        let Some(index) = index else {
            return events;
        };
        let value = if random_boolean(self.options.four_chance, random) {
            RARE_VALUE
        } else {
            COMMON_VALUE
        };
        let at = GridPoint {
            x: i32::try_from(index % self.options.size).expect("the number fits in an i32"),
            y: i32::try_from(index / self.options.size).expect("the number fits in an i32"),
        };
        events.push(Event::Spawn {
            id: self.next_id,
            at,
            value,
        });
        self.add_tile(value, at);
        events
    }

    /// The value of the tile on a cell, 0 for an empty one.
    fn shown_value(&self, point: GridPoint) -> usize {
        let found: Vec<_> = self
            .tiles
            .iter()
            .copied()
            .filter(|&tile| tile.at == point)
            .collect();
        if found.is_empty() {
            return 0;
        }
        found[0].value
    }

    /// Rows of values as the board shows them now; 0 is an empty cell.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    #[must_use]
    pub fn board(&self) -> Vec<Vec<usize>> {
        (0..self.options.size)
            .map(|y| {
                (0..self.options.size)
                    .map(|x| {
                        self.shown_value(GridPoint {
                            x: i32::try_from(x).expect("the number fits in an i32"),
                            y: i32::try_from(y).expect("the number fits in an i32"),
                        })
                    })
                    .collect()
            })
            .collect()
    }

    /// The row a tile slides along, or its column when it slides up or down.
    fn tile_line(tile: Tile, direction: Direction) -> i64 {
        if matches!(direction, Direction::Up | Direction::Down) {
            return i64::from(tile.at.x);
        }
        i64::from(tile.at.y)
    }

    /// How far along its line a tile is: lowest nearest the edge it slides to.
    fn tile_place(tile: Tile, direction: Direction) -> i64 {
        let at = tile.at;
        if direction == Direction::Left {
            return i64::from(at.x);
        }
        if direction == Direction::Right {
            return -i64::from(at.x);
        }
        if direction == Direction::Up {
            return i64::from(at.y);
        }
        -i64::from(at.y)
    }

    /// The cell of the board that `spot` is on when tiles slide left, turned to the direction they
    /// slide in: `x` counts from the edge they slide to and `y` counts the lines.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn line_cell(&self, direction: Direction, spot: GridPoint) -> GridPoint {
        if direction == Direction::Left {
            return spot;
        }
        let far_place =
            self.options.size - 1 - usize::try_from(spot.x).expect("the number fits in a usize");
        if direction == Direction::Right {
            return GridPoint {
                x: i32::try_from(far_place).expect("the number fits in an i32"),
                y: spot.y,
            };
        }
        if direction == Direction::Up {
            return GridPoint {
                x: spot.y,
                y: spot.x,
            };
        }
        GridPoint {
            x: spot.y,
            y: i32::try_from(far_place).expect("the number fits in an i32"),
        }
    }

    /// Puts a tile on the cell it slides to, or merges two into a new one there.
    fn settle(&mut self, group: &[Tile], cell: GridPoint) -> Vec<Event> {
        let mut events = Vec::new();
        let tile = group[0];
        let second = group[group.len() - 1];
        let is_merging = group.len() == 2;
        for &moved in group {
            if is_merging || moved.at != cell {
                events.push(Event::Move {
                    id: moved.id,
                    from: moved.at,
                    to: cell,
                });
            }
        }
        if is_merging {
            let value = tile.value + second.value;
            events.push(Event::Merge {
                first: tile.id,
                second: second.id,
                into: self.next_id,
                at: cell,
                value,
            });
            self.score += value;
            self.add_tile(value, cell);
        } else {
            let settled = Tile { at: cell, ..tile };
            self.tiles.push(settled);
        }
        events
    }

    /// Slides every tile toward an edge, without adding one.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    pub fn slide(&mut self, direction: Direction) -> Vec<Event> {
        let mut events = Vec::new();
        let before = self.tiles.clone();
        self.tiles = Vec::new();
        for line in 0..self.options.size {
            let row: Vec<_> = before
                .iter()
                .copied()
                .filter(|&tile| {
                    Self::tile_line(tile, direction)
                        == i64::try_from(line).expect("the number fits in an i64")
                })
                .collect();
            let sorted = sorted_items(&row, |tile| Self::tile_place(tile, direction));
            let groups = joined_pairs(&sorted, |first, second| first.value == second.value);
            for (place, group) in groups.iter().enumerate() {
                let spot = GridPoint {
                    x: i32::try_from(place).expect("the number fits in an i32"),
                    y: i32::try_from(line).expect("the number fits in an i32"),
                };
                let cell = self.line_cell(direction, spot);
                events.extend(self.settle(group, cell));
            }
        }
        self.best = self.best.max(self.score);
        events
    }

    /// Whether a cell is empty or two neighbours are equal.
    #[must_use]
    pub fn can_move(&self) -> bool {
        if self.tiles.len() < self.options.size * self.options.size {
            return true;
        }
        self.tiles.iter().copied().any(|tile| {
            self.tiles
                .iter()
                .copied()
                .any(|other| tile.value == other.value && is_grid_neighbour(tile.at, other.at))
        })
    }

    fn update_status(&mut self) {
        if !self.has_continued
            && self
                .tiles
                .iter()
                .copied()
                .any(|tile| tile.value >= self.options.target)
        {
            self.status = Status::Won;
        } else if self.can_move() {
            self.status = Status::Playing;
        } else {
            self.status = Status::Lost;
        }
    }

    /// The player goes on after reaching the target.
    pub fn continue_game(&mut self) {
        if self.status != Status::Won {
            return;
        }
        self.has_continued = true;
        self.status = Status::Playing;
    }

    /// Whether a tile is not where it was when the tiles were `earlier`.
    fn has_changed_since(&self, earlier: &[Tile]) -> bool {
        self.tiles.iter().copied().any(|tile| {
            !earlier
                .iter()
                .copied()
                .any(|other| other.id == tile.id && other.at == tile.at)
        })
    }

    /// A whole turn. Changes nothing when the slide changes nothing, and once the game is won or lost.
    pub fn apply_move(&mut self, direction: Direction, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        if self.status != Status::Playing {
            return events;
        }
        let earlier = self.tiles.clone();
        events.extend(self.slide(direction));
        if !self.has_changed_since(&earlier) {
            return events;
        }
        events.extend(self.spawn_tile(random));
        self.update_status();
        events
    }
}

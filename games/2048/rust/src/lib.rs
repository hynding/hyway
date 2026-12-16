//! 2048 game logic. Pure and UI-agnostic: every operation returns a new
//! state plus a list of events a renderer can use to drive animations.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::{merged_line, random_item, unoccupied_indices};
use hyway_core::math::random::{random_boolean, random_integer};

pub use hyway_core::math::geometry::Direction;
pub use hyway_core::math::random::{Rng, SeededRng};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Position {
    pub row: usize,
    pub col: usize,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Tile {
    /// Stable across moves so a UI can animate the same element.
    pub id: u32,
    pub value: u32,
    pub pos: Position,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Won,
    Lost,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Options {
    pub size: usize,
    pub target: u32,
    /// Probability that a spawned tile is a 4 instead of a 2.
    pub four_chance: f64,
    /// Tiles every game starts with.
    pub start_tiles: usize,
    /// Additional start tiles on top of `start_tiles`.
    pub extra_start_tiles: usize,
    /// If false the total is exactly `start_tiles + extra_start_tiles`.
    /// If true, the extra count is random: between 0 and `extra_start_tiles`.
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

#[derive(Clone, Debug, PartialEq)]
pub enum Event {
    Move {
        id: u32,
        from: Position,
        to: Position,
    },
    Merge {
        ids: [u32; 2],
        into: u32,
        at: Position,
        value: u32,
    },
    Spawn {
        id: u32,
        at: Position,
        value: u32,
    },
}

#[derive(Clone, Debug, PartialEq)]
pub struct GameState {
    pub size: usize,
    pub tiles: Vec<Tile>,
    pub score: u32,
    pub best: u32,
    pub status: Status,
    /// True once the target was reached and the player chose to continue.
    pub keep_playing: bool,
    next_id: u32,
    options: Options,
}

#[derive(Clone, Debug, PartialEq)]
pub struct MoveResult {
    pub moved: bool,
    pub score_gained: u32,
    pub events: Vec<Event>,
}

/// Maps a line and a position along it to the board, leading edge (where tiles slide to) first.
#[derive(Clone, Copy)]
struct SlideAxis {
    dir: Direction,
    size: usize,
}

impl SlideAxis {
    fn position(self, line: usize, along: usize) -> Position {
        let back = self.size - 1 - along;
        match self.dir {
            Direction::Left => Position {
                row: line,
                col: along,
            },
            Direction::Right => Position {
                row: line,
                col: back,
            },
            Direction::Up => Position {
                row: along,
                col: line,
            },
            Direction::Down => Position {
                row: back,
                col: line,
            },
        }
    }

    fn cell_index(self, line: usize, along: usize) -> usize {
        let position = self.position(line, along);
        position.row * self.size + position.col
    }
}

/// The board a slide builds, line by line.
struct Slide {
    tiles: Vec<Tile>,
    events: Vec<Event>,
    gained: u32,
    moved: bool,
    next_id: u32,
}

impl Slide {
    fn new(next_id: u32) -> Self {
        Self {
            tiles: Vec::new(),
            events: Vec::new(),
            gained: 0,
            moved: false,
            next_id,
        }
    }

    /// Slides one line's `cells` toward its leading edge; `position` maps an index along the line to the board.
    fn place_line(&mut self, cells: &[Option<Tile>], position: impl Fn(usize) -> Position) {
        let merged = merged_line(
            cells,
            |a, b| a.value == b.value,
            |a, b| Tile {
                value: a.value + b.value,
                ..*a
            },
        );
        for (along, entry) in merged.iter().enumerate() {
            let sources: Vec<Tile> = entry.sources.iter().filter_map(|&i| cells[i]).collect();
            match sources.as_slice() {
                [first, second] => self.place_merged([*first, *second], position(along)),
                [tile] => self.place_single(*tile, position(along)),
                _ => unreachable!("merged_line entries come from one or two filled cells"),
            }
        }
    }

    fn place_single(&mut self, tile: Tile, to: Position) {
        self.tiles.push(Tile { pos: to, ..tile });
        if tile.pos == to {
            return;
        }
        self.moved = true;
        self.events.push(Event::Move {
            id: tile.id,
            from: tile.pos,
            to,
        });
    }

    fn place_merged(&mut self, pair: [Tile; 2], to: Position) {
        let value = pair[0].value + pair[1].value;
        let id = self.next_id;
        self.next_id += 1;
        self.tiles.push(Tile { id, value, pos: to });
        self.gained += value;
        self.moved = true;
        for tile in pair {
            self.events.push(Event::Move {
                id: tile.id,
                from: tile.pos,
                to,
            });
        }
        self.events.push(Event::Merge {
            ids: [pair[0].id, pair[1].id],
            into: id,
            at: to,
            value,
        });
    }
}

impl GameState {
    #[expect(
        clippy::cast_possible_truncation,
        clippy::cast_possible_wrap,
        clippy::cast_sign_loss,
        reason = "extra start tiles are few enough to fit a board, and random_integer stays in [0, extra]"
    )]
    pub fn new(rng: &mut impl Rng, options: Options, best: u32) -> (Self, Vec<Event>) {
        let mut state = Self::empty(options, best);
        let mut events = Vec::new();
        let extra = if options.random_start_tiles {
            random_integer(0, options.extra_start_tiles as i64, rng) as usize
        } else {
            options.extra_start_tiles
        };
        for _ in 0..options.start_tiles + extra {
            events.extend(state.spawn(rng));
        }
        state.update_status();
        (state, events)
    }

    fn empty(options: Options, best: u32) -> Self {
        Self {
            size: options.size,
            tiles: Vec::new(),
            score: 0,
            best,
            status: Status::Playing,
            keep_playing: false,
            next_id: 1,
            options,
        }
    }

    /// Build a state from a row-major grid of values (0 = empty).
    #[must_use]
    pub fn from_grid(grid: &[Vec<u32>], options: Options) -> Self {
        let mut state = Self::empty(
            Options {
                size: grid.len(),
                ..options
            },
            0,
        );
        let filled = grid.iter().enumerate().flat_map(|(row, values)| {
            values
                .iter()
                .enumerate()
                .filter(|(_, &value)| value > 0)
                .map(move |(col, &value)| (Position { row, col }, value))
        });
        for (pos, value) in filled {
            let id = state.next_id;
            state.next_id += 1;
            state.tiles.push(Tile { id, value, pos });
        }
        state.update_status();
        state
    }

    /// Row-major grid of tile values; 0 is empty.
    #[must_use]
    pub fn to_grid(&self) -> Vec<Vec<u32>> {
        let mut grid = vec![vec![0; self.size]; self.size];
        for t in &self.tiles {
            grid[t.pos.row][t.pos.col] = t.value;
        }
        grid
    }

    #[must_use]
    pub fn empty_cells(&self) -> Vec<Position> {
        let n = self.size;
        let occupied = self.tiles.iter().map(|t| t.pos.row * n + t.pos.col);
        unoccupied_indices(n * n, occupied)
            .into_iter()
            .map(|i| Position {
                row: i / n,
                col: i % n,
            })
            .collect()
    }

    #[must_use]
    pub fn can_move(&self) -> bool {
        if !self.empty_cells().is_empty() {
            return true;
        }
        let g = self.to_grid();
        let n = self.size;
        (0..n).any(|r| {
            (0..n).any(|c| {
                (c + 1 < n && g[r][c] == g[r][c + 1]) || (r + 1 < n && g[r][c] == g[r + 1][c])
            })
        })
    }

    /// Spawns a tile in a random empty cell. Returns the spawn event, if any.
    pub fn spawn(&mut self, rng: &mut impl Rng) -> Option<Event> {
        let cells = self.empty_cells();
        if cells.is_empty() {
            return None;
        }
        let at = *random_item(&cells, rng)?;
        let value = if random_boolean(self.options.four_chance, rng) {
            4
        } else {
            2
        };
        let id = self.next_id;
        self.next_id += 1;
        self.tiles.push(Tile { id, value, pos: at });
        Some(Event::Spawn { id, at, value })
    }

    /// Applies a move without spawning a new tile.
    pub fn slide(&mut self, dir: Direction) -> MoveResult {
        let axis = SlideAxis {
            dir,
            size: self.size,
        };
        let by_cell = self.tiles_by_cell();
        let mut slide = Slide::new(self.next_id);
        for line in 0..self.size {
            let cells: Vec<Option<Tile>> = (0..self.size)
                .map(|along| by_cell[axis.cell_index(line, along)])
                .collect();
            slide.place_line(&cells, |along| axis.position(line, along));
        }
        if !slide.moved {
            return MoveResult {
                moved: false,
                score_gained: 0,
                events: Vec::new(),
            };
        }
        self.tiles = slide.tiles;
        self.next_id = slide.next_id;
        self.score += slide.gained;
        self.best = self.best.max(self.score);
        MoveResult {
            moved: true,
            score_gained: slide.gained,
            events: slide.events,
        }
    }

    /// Each cell's tile, row-major.
    fn tiles_by_cell(&self) -> Vec<Option<Tile>> {
        let mut by_cell = vec![None; self.size * self.size];
        for tile in &self.tiles {
            by_cell[tile.pos.row * self.size + tile.pos.col] = Some(*tile);
        }
        by_cell
    }

    /// Full turn: slide, spawn a tile if anything changed, then update status.
    pub fn apply_move(&mut self, dir: Direction, rng: &mut impl Rng) -> MoveResult {
        if self.status == Status::Lost || (self.status == Status::Won && !self.keep_playing) {
            return MoveResult {
                moved: false,
                score_gained: 0,
                events: Vec::new(),
            };
        }
        let mut result = self.slide(dir);
        if result.moved {
            result.events.extend(self.spawn(rng));
            self.update_status();
        }
        result
    }

    /// Player chooses to keep playing after reaching the target.
    pub fn continue_game(&mut self) {
        if self.status == Status::Won {
            self.keep_playing = true;
            self.status = Status::Playing;
        }
    }

    fn update_status(&mut self) {
        self.status =
            if !self.keep_playing && self.tiles.iter().any(|t| t.value >= self.options.target) {
                Status::Won
            } else if !self.can_move() {
                Status::Lost
            } else {
                Status::Playing
            };
    }
}

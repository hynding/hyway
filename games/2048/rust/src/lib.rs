//! 2048 game logic. Pure and UI-agnostic: every operation returns a new
//! state plus a list of events a renderer can use to drive animations.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    Up,
    Down,
    Left,
    Right,
}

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
    Move { id: u32, from: Position, to: Position },
    Merge { ids: [u32; 2], into: u32, at: Position, value: u32 },
    Spawn { id: u32, at: Position, value: u32 },
}

/// Source of randomness; implement it to plug in any RNG.
pub trait Rng {
    /// Returns a value in `[0, 1)`.
    fn next_f64(&mut self) -> f64;
}

/// Small deterministic RNG (SplitMix64) for tests and replays.
#[derive(Clone, Debug)]
pub struct SeededRng(u64);

impl SeededRng {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl Rng for SeededRng {
    fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z >> 11) as f64 / (1u64 << 53) as f64
    }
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

impl GameState {
    pub fn new(rng: &mut impl Rng, options: Options, best: u32) -> (Self, Vec<Event>) {
        let mut state = Self::empty(options, best);
        let mut events = Vec::new();
        let extra = if options.random_start_tiles {
            ((rng.next_f64() * (options.extra_start_tiles + 1) as f64) as usize).min(options.extra_start_tiles)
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
    pub fn from_grid(grid: &[Vec<u32>], options: Options) -> Self {
        let mut state = Self::empty(Options { size: grid.len(), ..options }, 0);
        for (r, row) in grid.iter().enumerate() {
            for (c, &value) in row.iter().enumerate() {
                if value > 0 {
                    let id = state.next_id;
                    state.next_id += 1;
                    state.tiles.push(Tile { id, value, pos: Position { row: r, col: c } });
                }
            }
        }
        state.update_status();
        state
    }

    /// Row-major grid of tile values; 0 is empty.
    pub fn to_grid(&self) -> Vec<Vec<u32>> {
        let mut grid = vec![vec![0; self.size]; self.size];
        for t in &self.tiles {
            grid[t.pos.row][t.pos.col] = t.value;
        }
        grid
    }

    pub fn empty_cells(&self) -> Vec<Position> {
        let grid = self.to_grid();
        let mut out = Vec::new();
        for (r, row) in grid.iter().enumerate() {
            for (c, &v) in row.iter().enumerate() {
                if v == 0 {
                    out.push(Position { row: r, col: c });
                }
            }
        }
        out
    }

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
        let idx = ((rng.next_f64() * cells.len() as f64) as usize).min(cells.len() - 1);
        let at = cells[idx];
        let value = if rng.next_f64() < self.options.four_chance { 4 } else { 2 };
        let id = self.next_id;
        self.next_id += 1;
        self.tiles.push(Tile { id, value, pos: at });
        Some(Event::Spawn { id, at, value })
    }

    /// Applies a move without spawning a new tile.
    pub fn slide(&mut self, dir: Direction) -> MoveResult {
        let n = self.size;
        // Maps (line, position along line) to board coordinates, leading edge first.
        let coord = |line: usize, pos: usize| match dir {
            Direction::Left => Position { row: line, col: pos },
            Direction::Right => Position { row: line, col: n - 1 - pos },
            Direction::Up => Position { row: pos, col: line },
            Direction::Down => Position { row: n - 1 - pos, col: line },
        };
        let mut by_cell: Vec<Option<Tile>> = vec![None; n * n];
        for t in &self.tiles {
            by_cell[t.pos.row * n + t.pos.col] = Some(*t);
        }
        let mut tiles = Vec::new();
        let mut events = Vec::new();
        let mut gained = 0;
        let mut moved = false;
        let mut next_id = self.next_id;

        for line in 0..n {
            let queue: Vec<Tile> = (0..n)
                .filter_map(|p| {
                    let c = coord(line, p);
                    by_cell[c.row * n + c.col]
                })
                .collect();
            let (mut i, mut target) = (0, 0);
            while i < queue.len() {
                let a = queue[i];
                let dest = coord(line, target);
                match queue.get(i + 1) {
                    Some(b) if b.value == a.value => {
                        let value = a.value * 2;
                        let id = next_id;
                        next_id += 1;
                        tiles.push(Tile { id, value, pos: dest });
                        gained += value;
                        events.push(Event::Move { id: a.id, from: a.pos, to: dest });
                        events.push(Event::Move { id: b.id, from: b.pos, to: dest });
                        events.push(Event::Merge { ids: [a.id, b.id], into: id, at: dest, value });
                        moved = true;
                        i += 2;
                    }
                    _ => {
                        tiles.push(Tile { pos: dest, ..a });
                        if a.pos != dest {
                            moved = true;
                            events.push(Event::Move { id: a.id, from: a.pos, to: dest });
                        }
                        i += 1;
                    }
                }
                target += 1;
            }
        }
        if !moved {
            return MoveResult { moved: false, score_gained: 0, events: Vec::new() };
        }
        self.tiles = tiles;
        self.next_id = next_id;
        self.score += gained;
        self.best = self.best.max(self.score);
        MoveResult { moved: true, score_gained: gained, events }
    }

    /// Full turn: slide, spawn a tile if anything changed, then update status.
    pub fn apply_move(&mut self, dir: Direction, rng: &mut impl Rng) -> MoveResult {
        if self.status == Status::Lost || (self.status == Status::Won && !self.keep_playing) {
            return MoveResult { moved: false, score_gained: 0, events: Vec::new() };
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
        self.status = if !self.keep_playing && self.tiles.iter().any(|t| t.value >= self.options.target) {
            Status::Won
        } else if !self.can_move() {
            Status::Lost
        } else {
            Status::Playing
        };
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn g(rows: [[u32; 4]; 4]) -> GameState {
        GameState::from_grid(&rows.iter().map(|r| r.to_vec()).collect::<Vec<_>>(), Options::default())
    }

    #[test]
    fn merges_once_per_pair() {
        let mut s = g([[2, 2, 2, 2], [0; 4], [0; 4], [0; 4]]);
        let r = s.slide(Direction::Left);
        assert_eq!(s.to_grid()[0], vec![4, 4, 0, 0]);
        assert_eq!(r.score_gained, 8);
    }

    #[test]
    fn leading_tiles_merge_first() {
        let mut s = g([[2, 2, 2, 0], [0; 4], [0; 4], [0; 4]]);
        s.slide(Direction::Right);
        assert_eq!(s.to_grid()[0], vec![0, 0, 2, 4]);
    }

    #[test]
    fn vertical_move() {
        let mut s = g([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [0; 4]]);
        s.slide(Direction::Down);
        let col: Vec<u32> = s.to_grid().iter().map(|r| r[0]).collect();
        assert_eq!(col, vec![0, 0, 4, 4]);
    }

    #[test]
    fn noop_move_spawns_nothing() {
        let mut s = g([[2, 0, 0, 0], [0; 4], [0; 4], [0; 4]]);
        let r = s.apply_move(Direction::Left, &mut SeededRng::new(1));
        assert!(!r.moved);
        assert_eq!(s.tiles.len(), 1);
    }

    #[test]
    fn move_spawns_and_emits_events() {
        let mut s = g([[0, 0, 0, 2], [0; 4], [0; 4], [0; 4]]);
        let r = s.apply_move(Direction::Left, &mut SeededRng::new(3));
        assert!(r.moved);
        assert!(r.events.iter().any(|e| matches!(e, Event::Spawn { .. })));
        assert_eq!(s.tiles.len(), 2);
    }

    #[test]
    fn loss_win_continue() {
        let lost = g([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
        assert_eq!(lost.status, Status::Lost);
        let mut won = g([[1024, 1024, 0, 0], [0; 4], [0; 4], [0; 4]]);
        won.apply_move(Direction::Left, &mut SeededRng::new(1));
        assert_eq!(won.status, Status::Won);
        won.continue_game();
        assert_eq!(won.status, Status::Playing);
    }

    #[test]
    fn configurable_start_tiles() {
        let o = Options { start_tiles: 3, extra_start_tiles: 2, ..Options::default() };
        assert_eq!(GameState::new(&mut SeededRng::new(1), o, 0).0.tiles.len(), 5);
        for seed in 0..20 {
            let o = Options { extra_start_tiles: 3, random_start_tiles: true, ..Options::default() };
            let n = GameState::new(&mut SeededRng::new(seed), o, 0).0.tiles.len();
            assert!((2..=5).contains(&n));
        }
    }

    #[test]
    fn deterministic_with_seed() {
        let (a, _) = GameState::new(&mut SeededRng::new(42), Options::default(), 0);
        let (b, _) = GameState::new(&mut SeededRng::new(42), Options::default(), 0);
        assert_eq!(a.to_grid(), b.to_grid());
        assert_eq!(a.tiles.len(), 2);
    }
}

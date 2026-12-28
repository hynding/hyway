//! Match tile group: swap neighbouring tiles to line up a group of one kind (3 by default, up to
//! 6). Cleared tiles are refilled from one or more sides of the board, and each side's next tiles
//! wait just outside it. Turn-based, pure and UI-agnostic: `swap` gives the events to animate.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::sorted_items;
use hyway_core::data_structures::grids::{
    equal_box_points, grid_item, grid_points, has_equal_box, is_grid_neighbour, is_point_in_grid,
    random_varied_grid, replaced_grid_items, ring_distance, swapped_grid_items,
};
use hyway_core::math::random::{random_integer, retried_result};

pub use hyway_core::data_structures::grids::{GridPoint, GridSize, VariedGridPlan};
pub use hyway_core::math::random::Rng;

/// The narrowest and shortest board.
pub const MIN_BOARD_LENGTH: usize = 3;

/// The widest and tallest board.
pub const MAX_BOARD_LENGTH: usize = 16;

/// The fewest tiles in a line that clear.
pub const MIN_MATCH_SIZE: usize = 3;

/// The most a line can be asked to have.
pub const MAX_MATCH_SIZE: usize = 6;

/// The fewest kinds of tile: with three, a deal always has one that lines nothing up.
pub const MIN_TILE_KINDS: usize = 3;

/// The most kinds of tile.
pub const MAX_TILE_KINDS: usize = 8;

/// Points for each cleared tile, times the chain.
pub const POINTS_PER_TILE: usize = 10;

/// Boards dealt before a new game settles for one without a swap that lines anything up.
const MAX_DEALS: usize = 1000;

/// Every side, in the order that breaks ties between equally near ones.
const EDGES: [Edge; 4] = [
    Edge {
        side: Side::Top,
        across: 0,
        down: 1,
    },
    Edge {
        side: Side::Bottom,
        across: 0,
        down: -1,
    },
    Edge {
        side: Side::Left,
        across: 1,
        down: 0,
    },
    Edge {
        side: Side::Right,
        across: -1,
        down: 0,
    },
];

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Options {
    /// Columns, 3 to 16.
    pub width: usize,
    /// Rows, 3 to 16.
    pub height: usize,
    /// Tiles of one kind in a line that clear, 3 to 6.
    pub match_size: usize,
    /// Kinds of tile, 3 to 8.
    pub tile_kinds: usize,
    /// Sides that new tiles come in from, each once.
    pub sides: Vec<Side>,
    /// Moves before the game is over, if there is a limit.
    pub move_limit: Option<usize>,
    /// Whether a filled box of one kind clears too; its size comes from the match size.
    pub box_matches: bool,
    /// Whether a box also clears every tile within the blast radius. Needs `box matches`.
    pub exploding_boxes: bool,
    /// Steps from a box that an explosion reaches, 1 to half the longest side.
    pub blast_radius: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            width: 8,
            height: 8,
            match_size: 3,
            tile_kinds: 6,
            sides: vec![Side::Top],
            move_limit: Some(30),
            box_matches: false,
            exploding_boxes: false,
            blast_radius: 1,
        }
    }
}

/// An edge of the board that new tiles come in from.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    Top,
    Bottom,
    Left,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Over,
}

/// Why a game is over.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OverReason {
    MovesSpent,
    Stuck,
}

/// The cells of one column or row that a side refills.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Lane {
    pub side: Side,
    /// The cell just outside the board where the next tile waits.
    pub mouth: GridPoint,
    /// One step inward from the side.
    pub step: GridPoint,
    /// The cells it refills, from the side inward.
    pub cells: Vec<GridPoint>,
}

/// A tile blown up by an exploding box.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Explosion {
    pub cell: GridPoint,
    /// Steps from the box.
    pub ring: usize,
}

/// A tile sliding to a new cell.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Drop {
    /// Where it starts, outside the board for a new tile.
    pub from: GridPoint,
    pub to: GridPoint,
    pub tile: usize,
    pub is_new: bool,
}

/// The cells of the lane at `place` whose tiles are left.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Clearing {
    pub place: usize,
    pub kept: Vec<GridPoint>,
}

/// What fills one lane, and the tile that then waits outside it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Refill {
    pub drops: Vec<Drop>,
    pub next: usize,
}

/// A side, and one step inward from it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Edge {
    pub side: Side,
    pub across: i32,
    pub down: i32,
}

/// Two neighbouring cells.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct TilePair {
    pub one: GridPoint,
    pub other: GridPoint,
}

/// The next tile of a lane, just outside the board.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct WaitingTile {
    pub side: Side,
    pub cell: GridPoint,
    pub tile: usize,
}

/// What a swap reports, for the renderer to animate.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Event {
    Swap {
        pair: TilePair,
    },
    Reject {
        pair: TilePair,
    },
    Clear {
        cells: Vec<GridPoint>,
        exploded: Vec<Explosion>,
        chain: usize,
        points: usize,
    },
    Drop {
        drops: Vec<Drop>,
        incoming: Vec<usize>,
    },
    Over {
        reason: OverReason,
    },
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub options: Options,
    /// The kind of each tile, from 0 up, in rows from the top; full between moves.
    pub tiles: Vec<Vec<usize>>,
    /// The lanes that new tiles enter along, side by side.
    pub lanes: Vec<Lane>,
    /// The next tile of each lane, in the order of `lanes`.
    pub incoming: Vec<usize>,
    pub score: usize,
    pub moves: usize,
    /// What is left of the move limit, if any.
    pub moves_left: Option<usize>,
    pub status: Status,
    pub over_reason: Option<OverReason>,
}

impl GameState {
    /// The options, once the board's size, tiles and sides are known to work.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    fn checked_board(options: &Options) -> Options {
        assert!(
            (MIN_BOARD_LENGTH..=MAX_BOARD_LENGTH).contains(&options.width),
            "width must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            (MIN_BOARD_LENGTH..=MAX_BOARD_LENGTH).contains(&options.height),
            "height must be between {MIN_BOARD_LENGTH} and {MAX_BOARD_LENGTH}"
        );
        assert!(
            (MIN_TILE_KINDS..=MAX_TILE_KINDS).contains(&options.tile_kinds),
            "tile kinds must be between {MIN_TILE_KINDS} and {MAX_TILE_KINDS}"
        );
        assert!(
            !options.sides.is_empty(),
            "sides must name at least one side"
        );
        assert!(
            Self::open_edges(options).len() >= options.sides.len(),
            "sides must not repeat"
        );
        options.clone()
    }

    /// The options, once they are all known to work together.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn checked_options(options: &Options) -> Options {
        let checked = Self::checked_board(options);
        assert!(
            (MIN_MATCH_SIZE..=MAX_MATCH_SIZE).contains(&checked.match_size),
            "match size must be between {MIN_MATCH_SIZE} and {MAX_MATCH_SIZE}"
        );
        assert!(
            checked.match_size <= checked.width || checked.match_size <= checked.height,
            "match size must fit on the board"
        );
        let moves = checked.move_limit;
        assert!(moves != Some(0), "move limit must be at least 1");
        Self::checked_boxes(&checked)
    }

    /// The options, once their boxes are known to work.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    fn checked_boxes(options: &Options) -> Options {
        assert!(
            !options.exploding_boxes || options.box_matches,
            "exploding boxes need box matches"
        );
        let furthest = Self::max_blast_radius(options.width, options.height);
        assert!(
            (1..=furthest).contains(&options.blast_radius),
            "blast radius must be between 1 and half the longest side"
        );
        options.clone()
    }

    /// A full board with no matches.
    fn dealt_rows(options: &Options, random: &mut impl Rng) -> Vec<Vec<usize>> {
        let size = GridSize {
            width: options.width,
            height: options.height,
        };
        let plan = VariedGridPlan {
            size,
            kinds: options.tile_kinds,
            boxes: Self::match_sizes(options),
        };
        random_varied_grid(&plan, random)
    }

    /// One try at a board with a swap to make.
    fn playable_rows(options: &Options, random: &mut impl Rng) -> Option<Vec<Vec<usize>>> {
        let dealt = Self::dealt_rows(options, random);
        if Self::is_playable(&dealt, options) {
            return Some(dealt);
        }
        None
    }

    /// A board with a swap to make, or after `max deals` tries (an extreme match size for the board)
    /// any deal.
    fn starting_rows(options: &Options, random: &mut impl Rng) -> Vec<Vec<usize>> {
        let found = retried_result(MAX_DEALS, || Self::playable_rows(options, random));
        let Some(found) = found else {
            return Self::dealt_rows(options, random);
        };
        found
    }

    /// A random kind of tile.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn random_tile(options: &Options, random: &mut impl Rng) -> usize {
        usize::try_from(random_integer(
            0,
            i64::try_from(options.tile_kinds - 1).expect("the number fits in an i64"),
            random,
        ))
        .expect("the number fits in a usize")
    }

    /// A game on a full board, which is over at once if no swap lines anything up.
    fn fresh_game(tiles: Vec<Vec<usize>>, options: Options, random: &mut impl Rng) -> Self {
        let ways_in = Self::board_lanes(&options);
        let mut state = Self {
            lanes: ways_in.clone(),
            incoming: ways_in
                .iter()
                .map(|_| Self::random_tile(&options, random))
                .collect(),
            score: 0,
            moves: 0,
            moves_left: options.move_limit,
            status: Status::Playing,
            over_reason: None,
            options,
            tiles,
        };
        if !state.can_swap() {
            state.status = Status::Over;
            state.over_reason = Some(OverReason::Stuck);
        }
        state
    }

    /// Deals a full board with no matches and at least one swap that makes one.
    #[must_use]
    pub fn new(options: &Options, random: &mut impl Rng) -> Self {
        let checked = Self::checked_options(options);
        let rows = Self::starting_rows(&checked, random);
        Self::fresh_game(rows, checked, random)
    }

    /// A game on the given rows of tile kinds, whose size takes the place of the options' own.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn from_rows(rows: &[Vec<usize>], options: &Options, random: &mut impl Rng) -> Self {
        assert!(!rows.is_empty(), "there must be at least one row");
        let width = rows[0].len();
        assert!(
            rows.iter().all(|row| row.len() == width),
            "every row must have the same width"
        );
        let sized = Options {
            width,
            height: rows.len(),
            match_size: options.match_size,
            tile_kinds: options.tile_kinds,
            sides: options.sides.clone(),
            move_limit: options.move_limit,
            box_matches: options.box_matches,
            exploding_boxes: options.exploding_boxes,
            blast_radius: options.blast_radius,
        };
        Self::fresh_game(rows.to_vec(), sized, random)
    }

    /// The edges that new tiles come in from.
    fn open_edges(options: &Options) -> Vec<Edge> {
        EDGES
            .iter()
            .copied()
            .filter(|&edge| options.sides.contains(&edge.side))
            .collect()
    }

    /// Steps from an edge to a point.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn edge_distance(point: GridPoint, edge: Edge, options: &Options) -> i32 {
        if edge.side == Side::Top {
            return point.y;
        }
        if edge.side == Side::Bottom {
            return i32::try_from(options.height - 1).expect("the number fits in an i32") - point.y;
        }
        if edge.side == Side::Left {
            return point.x;
        }
        i32::try_from(options.width - 1).expect("the number fits in an i32") - point.x
    }

    /// The side whose new tiles reach a cell.
    fn cell_side(point: GridPoint, options: &Options) -> Side {
        let open = Self::open_edges(options);
        let nearest = sorted_items(&open, |edge| {
            i64::from(Self::edge_distance(point, edge, options))
        });
        let winner = nearest[0];
        winner.side
    }

    /// The side of each cell in a row.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn row_sides(row: usize, options: &Options) -> Vec<Side> {
        let points: Vec<_> = (0..options.width)
            .map(|column| GridPoint {
                x: i32::try_from(column).expect("the number fits in an i32"),
                y: i32::try_from(row).expect("the number fits in an i32"),
            })
            .collect();
        points
            .iter()
            .copied()
            .map(|point| Self::cell_side(point, options))
            .collect()
    }

    /// The side whose new tiles reach each cell, in rows from the top.
    #[must_use]
    pub fn cell_sides(&self) -> Vec<Vec<Side>> {
        (0..self.options.height)
            .map(|row| Self::row_sides(row, &self.options))
            .collect()
    }

    /// The point some steps away from another; a count below 0 goes the other way.
    fn point_along(start: GridPoint, step: GridPoint, count: i32) -> GridPoint {
        GridPoint {
            x: start.x + step.x * count,
            y: start.y + step.y * count,
        }
    }

    /// The cells just outside the board along an edge.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn mouths(side: Side, options: &Options) -> Vec<GridPoint> {
        if side == Side::Top {
            return (0..options.width)
                .map(|column| GridPoint {
                    x: i32::try_from(column).expect("the number fits in an i32"),
                    y: -1,
                })
                .collect();
        }
        if side == Side::Bottom {
            return (0..options.width)
                .map(|column| GridPoint {
                    x: i32::try_from(column).expect("the number fits in an i32"),
                    y: i32::try_from(options.height).expect("the number fits in an i32"),
                })
                .collect();
        }
        if side == Side::Left {
            return (0..options.height)
                .map(|row| GridPoint {
                    x: -1,
                    y: i32::try_from(row).expect("the number fits in an i32"),
                })
                .collect();
        }
        (0..options.height)
            .map(|row| GridPoint {
                x: i32::try_from(options.width).expect("the number fits in an i32"),
                y: i32::try_from(row).expect("the number fits in an i32"),
            })
            .collect()
    }

    /// The lane that starts at a mouth.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn lane_at(mouth: GridPoint, edge: Edge, options: &Options) -> Lane {
        let step = GridPoint {
            x: edge.across,
            y: edge.down,
        };
        let depth = if edge.down == 0 {
            options.width
        } else {
            options.height
        };
        let line: Vec<_> = (0..depth)
            .map(|index| {
                Self::point_along(
                    mouth,
                    step,
                    i32::try_from(index + 1).expect("the number fits in an i32"),
                )
            })
            .collect();
        let cells: Vec<_> = line
            .iter()
            .copied()
            .filter(|&cell| Self::cell_side(cell, options) == edge.side)
            .collect();
        Lane {
            side: edge.side,
            mouth,
            step,
            cells,
        }
    }

    /// The lanes of an edge, without those that have no cells.
    fn edge_lanes(edge: Edge, options: &Options) -> Vec<Lane> {
        let all: Vec<_> = Self::mouths(edge.side, options)
            .iter()
            .copied()
            .map(|mouth| Self::lane_at(mouth, edge, options))
            .collect();
        all.iter()
            .filter(|&lane| !lane.cells.is_empty())
            .cloned()
            .collect()
    }

    /// Every lane, edge by edge.
    fn board_lanes(options: &Options) -> Vec<Lane> {
        let lane_lists: Vec<_> = Self::open_edges(options)
            .iter()
            .copied()
            .map(|edge| Self::edge_lanes(edge, options))
            .collect();
        lane_lists.concat()
    }

    fn waiting_tile_at(&self, place: usize) -> WaitingTile {
        let lane = &self.lanes[place];
        let tile = self.incoming[place];
        WaitingTile {
            side: lane.side,
            cell: lane.mouth,
            tile,
        }
    }

    /// The next tile of each lane, in the order of `lanes`.
    #[must_use]
    pub fn waiting_tiles(&self) -> Vec<WaitingTile> {
        (0..self.lanes.len())
            .map(|place| self.waiting_tile_at(place))
            .collect()
    }

    /// The next tiles of a side's lanes.
    #[must_use]
    pub fn side_queue(&self, side: Side) -> Vec<usize> {
        let there: Vec<_> = self
            .waiting_tiles()
            .iter()
            .copied()
            .filter(|&waiting| waiting.side == side)
            .collect();
        there.iter().copied().map(|waiting| waiting.tile).collect()
    }

    /// A size, and the same one on its side.
    fn both_ways(size: GridSize) -> Vec<GridSize> {
        let turned = GridSize {
            width: size.height,
            height: size.width,
        };
        let rest: Vec<_> = std::iter::once(turned).chain(Vec::new()).collect();
        std::iter::once(size).chain(rest).collect()
    }

    /// The boxes of one kind that clear: a line is a box one cell wide.
    fn match_sizes(options: &Options) -> Vec<GridSize> {
        let line = GridSize {
            width: options.match_size,
            height: 1,
        };
        let lines = Self::both_ways(line);
        lines
            .iter()
            .copied()
            .chain(Self::box_sizes(options))
            .collect()
    }

    /// Every cell in a line of at least the match size, or in a matching box, row by row. There are
    /// none between moves.
    #[must_use]
    pub fn matched_points(&self) -> Vec<GridPoint> {
        equal_box_points(&self.tiles, &Self::match_sizes(&self.options))
    }

    /// Every cell of the board, row by row.
    fn board_points(options: &Options) -> Vec<GridPoint> {
        let size = GridSize {
            width: options.width,
            height: options.height,
        };
        grid_points(size)
    }

    /// Every two cells that share an edge.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn tile_pairs(options: &Options) -> Vec<TilePair> {
        let points = Self::board_points(options);
        let lefts: Vec<_> = points
            .iter()
            .copied()
            .filter(|&point| {
                point.x + 1 < i32::try_from(options.width).expect("the number fits in an i32")
            })
            .collect();
        let tops: Vec<_> = points
            .iter()
            .copied()
            .filter(|&point| {
                point.y + 1 < i32::try_from(options.height).expect("the number fits in an i32")
            })
            .collect();
        let across: Vec<_> = lefts
            .iter()
            .copied()
            .map(|point| Self::pair_beside(point, 1, 0))
            .collect();
        let down: Vec<_> = tops
            .iter()
            .copied()
            .map(|point| Self::pair_beside(point, 0, 1))
            .collect();
        across.iter().copied().chain(down.iter().copied()).collect()
    }

    /// A cell and the one some columns and rows further.
    fn pair_beside(one: GridPoint, columns: i32, rows: i32) -> TilePair {
        let other = GridPoint {
            x: one.x + columns,
            y: one.y + rows,
        };
        TilePair { one, other }
    }

    /// Whether swapping two tiles lines up a match.
    fn is_lining_up(rows: &[Vec<usize>], pair: TilePair, sizes: &[GridSize]) -> bool {
        let swapped = swapped_grid_items(rows, pair.one, pair.other);
        has_equal_box(&swapped, sizes)
    }

    /// Whether some swap of neighbouring tiles lines up a match.
    fn is_playable(rows: &[Vec<usize>], options: &Options) -> bool {
        let sizes = Self::match_sizes(options);
        Self::tile_pairs(options)
            .iter()
            .copied()
            .any(|pair| Self::is_lining_up(rows, pair, &sizes))
    }

    /// Whether some swap of neighbouring tiles lines up a match.
    #[must_use]
    pub fn can_swap(&self) -> bool {
        Self::is_playable(&self.tiles, &self.options)
    }

    /// The box that matches for a match size, the short way across.
    #[must_use]
    pub fn box_size(match_size: usize) -> GridSize {
        let corners = match_size + 1;
        GridSize {
            width: corners / 2,
            height: match_size / 2 + 1,
        }
    }

    /// The largest blast radius: half the board's longest side.
    #[must_use]
    pub fn max_blast_radius(width: usize, height: usize) -> usize {
        let longest = width.max(height);
        longest / 2
    }

    /// The boxes that clear, which are none unless box matches are on.
    fn box_sizes(options: &Options) -> Vec<GridSize> {
        if !options.box_matches {
            return Vec::new();
        }
        let filled = Self::box_size(options.match_size);
        Self::both_ways(filled)
    }

    /// What a cell becomes if the boxes blow it up.
    fn blast(cell: GridPoint, boxed: &[GridPoint]) -> Explosion {
        let ring = ring_distance(cell, boxed);
        Explosion { cell, ring }
    }

    /// The tiles that matched boxes blow up: every other one within the blast radius.
    fn explosions(&self, matched: &[GridPoint], boxed: &[GridPoint]) -> Vec<Explosion> {
        if !self.options.exploding_boxes || boxed.is_empty() {
            return Vec::new();
        }
        let others: Vec<_> = Self::board_points(&self.options)
            .iter()
            .copied()
            .filter(|&point| !matched.contains(&point))
            .collect();
        let blasts: Vec<_> = others
            .iter()
            .copied()
            .map(|cell| Self::blast(cell, boxed))
            .collect();
        blasts
            .iter()
            .copied()
            .filter(|&blast| blast.ring <= self.options.blast_radius)
            .collect()
    }

    /// The drop of a tile that is left in a lane, which may not move.
    fn fall(&self, clearing: &Clearing, index: usize) -> Drop {
        let lane = &self.lanes[clearing.place];
        let cells = lane.cells.clone();
        let kept = clearing.kept.clone();
        let gap = cells.len() - kept.len();
        let from = kept[index];
        let to = cells[gap + index];
        let tile = grid_item(&self.tiles, from);
        Drop {
            from,
            to,
            tile,
            is_new: false,
        }
    }

    /// The drop of a new tile: the first of the queue goes deepest.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn entry(lane: &Lane, queue: &[usize], index: usize) -> Drop {
        let gap = queue.len() - 1;
        let from = Self::point_along(
            lane.mouth,
            lane.step,
            -i32::try_from(index).expect("the number fits in an i32"),
        );
        let to = lane.cells[gap - 1 - index];
        let tile = queue[index];
        Drop {
            from,
            to,
            tile,
            is_new: true,
        }
    }

    /// What fills the cleared cells of a lane.
    fn lane_refill(&self, clearing: &Clearing, random: &mut impl Rng) -> Refill {
        let lane = &self.lanes[clearing.place];
        let left = clearing.kept.len();
        let gap = lane.cells.len() - left;
        let waiting = self.incoming[clearing.place];
        let fresh: Vec<_> = (0..gap)
            .map(|_| Self::random_tile(&self.options, random))
            .collect();
        let queue: Vec<_> = std::iter::once(waiting).chain(fresh).collect();
        let falls: Vec<_> = (0..left).map(|index| self.fall(clearing, index)).collect();
        let moving: Vec<_> = falls
            .iter()
            .copied()
            .filter(|&drop| drop.from != drop.to)
            .collect();
        let entries: Vec<_> = (0..gap)
            .map(|index| Self::entry(lane, &queue, index))
            .collect();
        let drops: Vec<_> = moving
            .iter()
            .copied()
            .chain(entries.iter().copied())
            .collect();
        let next = queue[gap];
        Refill { drops, next }
    }

    /// What cleared cells leave of the lane at `place`.
    fn clearing_at(&self, place: usize, cleared: &[GridPoint]) -> Clearing {
        let lane = &self.lanes[place];
        let kept: Vec<_> = lane
            .cells
            .iter()
            .copied()
            .filter(|&cell| !cleared.contains(&cell))
            .collect();
        Clearing { place, kept }
    }

    /// Fills the cleared cells of every lane.
    fn refill_board(&mut self, cleared: &[GridPoint], random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let clearings: Vec<_> = (0..self.lanes.len())
            .map(|place| self.clearing_at(place, cleared))
            .collect();
        let refills: Vec<_> = clearings
            .iter()
            .map(|clearing| self.lane_refill(clearing, random))
            .collect();
        let drop_lists: Vec<_> = refills.iter().map(|refill| refill.drops.clone()).collect();
        let drops = drop_lists.concat();
        let landings: Vec<_> = drops.iter().copied().map(|drop| drop.to).collect();
        let landed: Vec<_> = drops.iter().copied().map(|drop| drop.tile).collect();
        self.tiles = replaced_grid_items(&self.tiles, &landings, &landed);
        self.incoming = refills.iter().map(|refill| refill.next).collect();
        events.push(Event::Drop {
            drops,
            incoming: self.incoming.clone(),
        });
        events
    }

    /// Whether two cells are neighbours on the board and swapping their tiles lines up a match.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn is_swap_allowed(&self, pair: TilePair) -> bool {
        if self.status != Status::Playing || !is_grid_neighbour(pair.one, pair.other) {
            return false;
        }
        if !is_point_in_grid(
            pair.one,
            i32::try_from(self.options.width).expect("the number fits in an i32"),
            i32::try_from(self.options.height).expect("the number fits in an i32"),
        ) {
            return false;
        }
        if !is_point_in_grid(
            pair.other,
            i32::try_from(self.options.width).expect("the number fits in an i32"),
            i32::try_from(self.options.height).expect("the number fits in an i32"),
        ) {
            return false;
        }
        Self::is_lining_up(&self.tiles, pair, &Self::match_sizes(&self.options))
    }

    /// Clears what matches and refills the board, chain after chain, until nothing lines up.
    fn settle(&mut self, chain: usize, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let matched = self.matched_points();
        if matched.is_empty() {
            return events;
        }
        let boxed = equal_box_points(&self.tiles, &Self::box_sizes(&self.options));
        let exploded = self.explosions(&matched, &boxed);
        let blasted: Vec<_> = exploded.iter().copied().map(|blast| blast.cell).collect();
        let cells: Vec<_> = Self::board_points(&self.options)
            .iter()
            .copied()
            .filter(|&point| matched.contains(&point) || blasted.contains(&point))
            .collect();
        let points = cells.len() * POINTS_PER_TILE * chain;
        self.score += points;
        events.push(Event::Clear {
            cells: cells.clone(),
            exploded,
            chain,
            points,
        });
        events.extend(self.refill_board(&cells, random));
        events.extend(self.settle(chain + 1, random));
        events
    }

    /// Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
    /// and clears any chains that follow, then counts as a move. Any other swap (or one after the
    /// game is over) is rejected and changes nothing.
    pub fn swap(&mut self, pair: TilePair, random: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let is_allowed = self.is_swap_allowed(pair);
        if !is_allowed {
            events.push(Event::Reject { pair });
            return events;
        }
        self.tiles = swapped_grid_items(&self.tiles, pair.one, pair.other);
        events.push(Event::Swap { pair });
        events.extend(self.settle(1, random));
        events.extend(self.count_move());
        events
    }

    fn end_game(&mut self, reason: OverReason) -> Vec<Event> {
        let mut events = Vec::new();
        self.status = Status::Over;
        self.over_reason = Some(reason);
        events.push(Event::Over { reason });
        events
    }

    /// Counts a move, and ends the game after the last one.
    fn count_move(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.moves += 1;
        let limit = self.moves_left;
        let Some(limit) = limit else {
            if !self.can_swap() {
                events.extend(self.end_game(OverReason::Stuck));
            }
            return events;
        };
        self.moves_left = Some(limit - 1);
        if limit == 1 {
            events.extend(self.end_game(OverReason::MovesSpent));
            return events;
        }
        if !self.can_swap() {
            events.extend(self.end_game(OverReason::Stuck));
        }
        events
    }
}

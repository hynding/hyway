use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::random::Rng;

use crate::board::{is_neighbour, is_on_board, Board};
use crate::constants::POINTS_PER_TILE;
use crate::deal::deal;
use crate::lanes::{board_lanes, cell_side};
use crate::matching::{find_clearing, find_matched_cells, has_matching_swap, Clearing};
use crate::refill::{incoming_tiles, Settling};
use crate::{Event, Lane, Options, OverReason, Side, Status, Tile};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub width: usize,
    pub height: usize,
    /// Row-major, `tiles[y * width + x]`; always full between moves.
    pub tiles: Vec<Tile>,
    /// The next tile of each lane, in the order of `lanes()`.
    pub incoming: Vec<Tile>,
    pub score: u32,
    pub moves: u32,
    /// `None` when there is no move limit.
    pub moves_left: Option<u32>,
    pub status: Status,
    pub over_reason: Option<OverReason>,
    pub options: Options,
}

impl GameState {
    fn playing(tiles: Vec<Tile>, options: Options, rng: &mut impl Rng) -> Self {
        let incoming = incoming_tiles(&board_lanes(&options), options.tile_kinds, rng);
        Self {
            width: options.width,
            height: options.height,
            tiles,
            incoming,
            score: 0,
            moves: 0,
            moves_left: options.move_limit,
            status: Status::Playing,
            over_reason: None,
            options,
        }
    }

    /// Deals a full board with no matches and at least one matching swap. If none turns up (an
    /// extreme match size for the board), the game starts over with the reason `NoMatches`.
    ///
    /// # Panics
    /// On invalid options; see `Options::validate`.
    pub fn new(options: Options, rng: &mut impl Rng) -> Self {
        options.validate();
        let dealt = deal(&options, rng);
        let mut state = Self::playing(dealt.tiles, options, rng);
        if !dealt.is_playable {
            state.status = Status::Over;
            state.over_reason = Some(OverReason::NoMatches);
        }
        state
    }

    /// A game on the given rows of tile kinds; the grid's size overrides the width and height options.
    ///
    /// # Panics
    /// On invalid options or rows of different widths.
    pub fn from_grid(grid: &[Vec<Tile>], options: Options, rng: &mut impl Rng) -> Self {
        let width = grid.first().map_or(0, Vec::len);
        let options = Options {
            width,
            height: grid.len(),
            ..options
        };
        options.validate();
        assert!(
            grid.iter().all(|row| row.len() == width),
            "every row must have the same width"
        );
        Self::playing(grid.concat(), options, rng)
    }

    pub fn to_grid(&self) -> Vec<Vec<Tile>> {
        self.tiles
            .chunks(self.width)
            .map(<[Tile]>::to_vec)
            .collect()
    }

    fn board(&self) -> Board {
        Board::from_tiles(self.width, self.height, &self.tiles)
    }

    /// The lanes that new tiles enter along, in the order of `incoming`.
    #[must_use]
    pub fn lanes(&self) -> Vec<Lane> {
        board_lanes(&self.options)
    }

    /// The side whose new tiles reach this cell.
    #[must_use]
    pub fn cell_side(&self, point: GridPoint) -> Side {
        cell_side(point, &self.options)
    }

    /// Cells that are part of a line of at least the match size, or of a matching box; empty between moves.
    #[must_use]
    pub fn matched_cells(&self) -> Vec<GridPoint> {
        find_matched_cells(&self.board(), &self.options)
    }

    /// True when some swap of neighbouring tiles lines up a match.
    #[must_use]
    pub fn can_swap(&self) -> bool {
        has_matching_swap(&self.board(), &self.options)
    }

    fn is_swap_allowed(&self, from: GridPoint, to: GridPoint) -> bool {
        self.status == Status::Playing
            && is_on_board(from, self.width, self.height)
            && is_on_board(to, self.width, self.height)
            && is_neighbour(from, to)
    }

    /// Clears matches and refills, chain after chain, until nothing lines up. Returns the events.
    #[expect(
        clippy::cast_possible_truncation,
        reason = "a board holds at most MAX_BOARD_LENGTH squared cells"
    )]
    fn cascade(&mut self, board: Board, rng: &mut impl Rng) -> Vec<Event> {
        let mut events = Vec::new();
        let mut settling = Settling {
            board,
            incoming: std::mem::take(&mut self.incoming),
        };
        for chain in 1.. {
            let Clearing { cells, exploded } = find_clearing(&settling.board, &self.options);
            if cells.is_empty() {
                break;
            }
            let points = cells.len() as u32 * POINTS_PER_TILE * chain;
            settling.board.clear(&cells);
            let drops = settling.refill(&self.options, rng);
            self.score += points;
            events.push(Event::Clear {
                cells,
                exploded,
                chain,
                points,
            });
            events.push(Event::Drop {
                drops,
                incoming: settling.incoming.clone(),
            });
        }
        self.tiles = settling.board.full_tiles();
        self.incoming = settling.incoming;
        events
    }

    fn over_reason(&self) -> Option<OverReason> {
        if self.moves_left == Some(0) {
            return Some(OverReason::OutOfMoves);
        }
        (!self.can_swap()).then_some(OverReason::NoMatches)
    }

    /// Swaps two neighbouring tiles. A swap that lines up a match clears it, refills from the sides
    /// and clears any chains that follow, then counts as a move. Any other swap (or one after the
    /// game is over) is rejected and changes nothing. Returns the events.
    #[expect(
        clippy::too_many_arguments,
        reason = "mirrors swap(state, from, to, random) in TypeScript; injected randomness is always last"
    )]
    pub fn swap(&mut self, from: GridPoint, to: GridPoint, rng: &mut impl Rng) -> Vec<Event> {
        let rejected = vec![Event::Reject { from, to }];
        if !self.is_swap_allowed(from, to) {
            return rejected;
        }
        let mut swapped = self.board();
        swapped.swap(from, to);
        if find_matched_cells(&swapped, &self.options).is_empty() {
            return rejected;
        }

        let mut events = vec![Event::Swap { from, to }];
        events.extend(self.cascade(swapped, rng));
        self.moves += 1;
        self.moves_left = self.moves_left.map(|left| left - 1);
        if let Some(reason) = self.over_reason() {
            self.status = Status::Over;
            self.over_reason = Some(reason);
            events.push(Event::Over { reason });
        }
        events
    }
}

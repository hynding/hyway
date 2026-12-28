//! Queue sort: pour the top run of one queue onto another until every queue holds one kind. A
//! run pours whole, onto an empty queue or matching items. Turn-based, pure and UI-agnostic:
//! each move gives the events to animate, and a solver finds pours that finish the game.

#[cfg(feature = "wasm")]
pub mod wasm;

use hyway_core::data_structures::arrays::{
    chunked_items, moved_items, shuffled_array, sorted_items, trailing_run_length,
};
use hyway_core::data_structures::graphs::{depth_first_steps, DepthFirstRules};
use hyway_core::math::digits::positional_number;
use hyway_core::math::random::retried_result;

pub use hyway_core::data_structures::arrays::ListMove;
pub use hyway_core::math::random::Rng;

/// The fewest items a queue has room for.
pub const MIN_QUEUE_SIZE: usize = 2;

/// The most items a queue has room for.
pub const MAX_QUEUE_SIZE: usize = 8;

/// The fewest kinds of item a game is dealt with.
pub const MIN_KINDS: usize = 2;

/// The most kinds of item a game is dealt with.
pub const MAX_KINDS: usize = 12;

/// The fewest queues that start empty.
pub const MIN_EMPTY_QUEUES: usize = 1;

/// The most queues that start empty.
pub const MAX_EMPTY_QUEUES: usize = 4;

/// Deals tried before a new game settles for one the solver may not finish.
const MAX_DEALS: usize = 49;

/// Distinct boards the solver looks at before it gives up.
const MAX_SOLVER_BOARDS: usize = 50000;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    /// Items one queue holds, 2 to 8.
    pub queue_size: usize,
    /// Kinds of item, 2 to 12; each fills one queue.
    pub kinds: usize,
    /// Queues that start empty, 1 to 4.
    pub empty_queues: usize,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            queue_size: 4,
            kinds: 6,
            empty_queues: 2,
        }
    }
}

/// Whether the queues are still being sorted.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Solved,
    Stuck,
}

/// The queues and how much each holds.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Board {
    /// The items in each queue, bottom first. An item is its kind, from 1 up.
    pub queues: Vec<Vec<usize>>,
    /// Items one queue holds.
    pub queue_size: usize,
}

/// What a move reports, for the renderer to animate. Queues are numbered from 0.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    Select {
        queue: usize,
        count: usize,
    },
    Deselect {
        queue: usize,
    },
    Pour {
        from: usize,
        to: usize,
        count: usize,
    },
    Reject {
        from: usize,
        to: usize,
    },
    Undo {
        from: usize,
        to: usize,
        count: usize,
    },
    Fill {
        queue: usize,
    },
    Solve,
    Stuck,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub board: Board,
    /// The queues as dealt, for restart.
    pub start: Board,
    /// Every pour since the start, oldest first, for undo.
    pub history: Vec<ListMove>,
    /// The queue whose top run is picked up, if any.
    pub selected: Option<usize>,
    pub status: Status,
}

impl GameState {
    /// Every item shuffled into full queues, one per kind, then the empty queues.
    fn dealt_board(options: Options, random: &mut impl Rng) -> Board {
        let items: Vec<_> = (0..options.kinds * options.queue_size)
            .map(|place| place / options.queue_size + 1)
            .collect();
        let shuffled = shuffled_array(&items, random);
        let full_queues = chunked_items(&shuffled, options.queue_size);
        let spare_queues: Vec<_> = (0..options.empty_queues).map(|_| Vec::new()).collect();
        Board {
            queues: full_queues
                .iter()
                .cloned()
                .chain(spare_queues.iter().cloned())
                .collect(),
            queue_size: options.queue_size,
        }
    }

    /// One try at a board that has no complete queue and that the solver can sort.
    fn playable_board(options: Options, random: &mut impl Rng) -> Option<Board> {
        let dealt = Self::dealt_board(options, random);
        if dealt
            .queues
            .iter()
            .any(|queue| Self::is_filled(queue, dealt.queue_size))
        {
            return None;
        }
        if Self::found_solution(&dealt).is_some() {
            return Some(dealt);
        }
        None
    }

    /// A playable board, or after `max deals` tries (only likely with one empty queue and many
    /// kinds) any deal.
    fn starting_board(options: Options, random: &mut impl Rng) -> Board {
        let playable = retried_result(MAX_DEALS, || Self::playable_board(options, random));
        let Some(playable) = playable else {
            return Self::dealt_board(options, random);
        };
        playable
    }

    /// Shuffles every item into one full queue per kind, then adds the empty queues.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn new(options: Options, random: &mut impl Rng) -> Self {
        assert!(
            (MIN_QUEUE_SIZE..=MAX_QUEUE_SIZE).contains(&options.queue_size),
            "queue size must be between {MIN_QUEUE_SIZE} and {MAX_QUEUE_SIZE}"
        );
        assert!(
            (MIN_KINDS..=MAX_KINDS).contains(&options.kinds),
            "kinds must be between {MIN_KINDS} and {MAX_KINDS}"
        );
        assert!(
            (MIN_EMPTY_QUEUES..=MAX_EMPTY_QUEUES).contains(&options.empty_queues),
            "empty queues must be between {MIN_EMPTY_QUEUES} and {MAX_EMPTY_QUEUES}"
        );
        let dealt = Self::starting_board(options, random);
        Self::from_board(dealt)
    }

    /// The board a table of rows shows: each row a queue, bottom first, with 0 for an empty slot.
    /// Every queue holds as many items as a row is long.
    #[must_use]
    pub fn filled_board(rows: &[Vec<usize>]) -> Board {
        let queues: Vec<_> = rows.iter().map(|row| Self::filled_slots(row)).collect();
        let queue_size = if rows.is_empty() { 0 } else { rows[0].len() };
        Board { queues, queue_size }
    }

    fn filled_slots(row: &[usize]) -> Vec<usize> {
        row.iter().copied().filter(|&item| item > 0).collect()
    }

    /// A game on the given board.
    ///
    /// # Panics
    ///
    /// When its input is refused, with the message that says why.
    #[must_use]
    pub fn from_board(board: Board) -> Self {
        assert!(!board.queues.is_empty(), "there must be at least one queue");
        assert!(
            (MIN_QUEUE_SIZE..=MAX_QUEUE_SIZE).contains(&board.queue_size),
            "queue size must be between {MIN_QUEUE_SIZE} and {MAX_QUEUE_SIZE}"
        );
        assert!(
            !board
                .queues
                .iter()
                .any(|queue| queue.len() > board.queue_size),
            "every queue must fit the queue size"
        );
        Self {
            start: board.clone(),
            history: Vec::new(),
            selected: None,
            status: Self::settled_status(&board),
            board,
        }
    }

    /// The kinds a game with these options is dealt.
    #[must_use]
    pub fn all_kinds(options: Options) -> Vec<usize> {
        (0..options.kinds).map(|place| place + 1).collect()
    }

    /// How many items of a kind there are in all the queues.
    #[must_use]
    pub fn item_count(&self, kind: usize) -> usize {
        let items = self.board.queues.concat();
        let alike: Vec<_> = items.iter().copied().filter(|&item| item == kind).collect();
        alike.len()
    }

    /// How many items lie on top of a queue and pour together: 0 when there is no such queue, or it
    /// is empty or complete.
    fn liftable_count(board: &Board, place: usize) -> usize {
        if place >= board.queues.len() {
            return 0;
        }
        let queue = &board.queues[place];
        let run = trailing_run_length(queue);
        if run == board.queue_size {
            0
        } else {
            run
        }
    }

    /// How many items a pour moves, or 0 when it is not allowed: the whole top run must fit onto an
    /// empty queue or one with the same top.
    fn pourable_count(board: &Board, from: usize, to: usize) -> usize {
        let run = Self::liftable_count(board, from);
        if run == 0 || from == to || to >= board.queues.len() {
            return 0;
        }
        let target = &board.queues[to];
        if target.len() + run > board.queue_size {
            return 0;
        }
        if target.is_empty() {
            return run;
        }
        let source = &board.queues[from];
        if target[target.len() - 1] == source[source.len() - 1] {
            run
        } else {
            0
        }
    }

    /// The board after the items of a pour have moved.
    fn poured_board(board: &Board, pour: ListMove) -> Board {
        let queues = moved_items(&board.queues, pour);
        Board {
            queues,
            queue_size: board.queue_size,
        }
    }

    /// Whether the top run of the queue `from` can pour onto the queue `to`.
    #[must_use]
    pub fn can_pour(&self, from: usize, to: usize) -> bool {
        Self::pourable_count(&self.board, from, to) > 0
    }

    /// Whether the queue is full of one kind.
    #[must_use]
    pub fn is_queue_complete(&self, queue: usize) -> bool {
        if queue >= self.board.queues.len() {
            return false;
        }
        let items = &self.board.queues[queue];
        Self::is_filled(items, self.board.queue_size)
    }

    /// Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching
    /// items, and a complete queue can't pour; any other pour is rejected and changes only the
    /// selection.
    pub fn pour(&mut self, from: usize, to: usize) -> Vec<Event> {
        let mut events = Vec::new();
        self.selected = None;
        let count = Self::pourable_count(&self.board, from, to);
        if count == 0 {
            events.push(Event::Reject { from, to });
            return events;
        }
        let made_pour = ListMove { from, to, count };
        self.board = Self::poured_board(&self.board, made_pour);
        self.history.push(made_pour);
        self.status = Self::settled_status(&self.board);
        events.push(Event::Pour { from, to, count });
        if self.is_queue_complete(to) {
            events.push(Event::Fill { queue: to });
        }
        if self.status == Status::Solved {
            events.push(Event::Solve);
        }
        if self.status == Status::Stuck {
            events.push(Event::Stuck);
        }
        events
    }

    /// With nothing selected, selects a queue that can pour (not empty or complete). Selecting it
    /// again deselects it; selecting another queue pours the selected one into it.
    pub fn select_queue(&mut self, queue: usize) -> Vec<Event> {
        let mut events = Vec::new();
        let source = self.selected;
        if source == Some(queue) {
            self.selected = None;
            events.push(Event::Deselect { queue });
            return events;
        }
        let Some(source) = source else {
            let count = Self::liftable_count(&self.board, queue);
            if count == 0 {
                return events;
            }
            self.selected = Some(queue);
            events.push(Event::Select { queue, count });
            return events;
        };
        events.extend(self.pour(source, queue));
        events
    }

    /// Takes back the last pour and clears the selection; with no pours, only clears the selection.
    pub fn undo(&mut self) -> Vec<Event> {
        let mut events = Vec::new();
        self.selected = None;
        if self.history.is_empty() {
            return events;
        }
        let last = self.history[self.history.len() - 1];
        let back = ListMove {
            from: last.to,
            to: last.from,
            count: last.count,
        };
        self.board = Self::poured_board(&self.board, back);
        self.history.pop();
        self.status = Self::settled_status(&self.board);
        events.push(Event::Undo {
            from: last.from,
            to: last.to,
            count: last.count,
        });
        events
    }

    /// Goes back to the queues as dealt, with no moves.
    pub fn restart(&mut self) {
        self.board.clone_from(&self.start);
        self.history = Vec::new();
        self.selected = None;
        self.status = Self::settled_status(&self.board);
    }

    /// Whether a pour only moves a queue of one kind to another place.
    fn is_moving_everything(board: &Board, pour: ListMove) -> bool {
        let source = &board.queues[pour.from];
        source.len() == pour.count
    }

    /// Whether the queue at `place` is not the first empty one.
    fn is_later_empty(board: &Board, place: usize) -> bool {
        (0..place).any(|earlier| board.queues[earlier].is_empty())
    }

    /// The pours worth trying, onto matching items first and then into the first empty queue.
    fn useful_pours(board: &Board) -> Vec<ListMove> {
        let pours = Self::allowed_pours(board);
        let onto_items: Vec<_> = pours
            .iter()
            .copied()
            .filter(|&pour| !board.queues[pour.to].is_empty())
            .collect();
        let into_empty: Vec<_> = pours
            .iter()
            .copied()
            .filter(|&pour| board.queues[pour.to].is_empty())
            .collect();
        let kept: Vec<_> = into_empty
            .iter()
            .copied()
            .filter(|&pour| {
                !Self::is_moving_everything(board, pour) && !Self::is_later_empty(board, pour.to)
            })
            .collect();
        onto_items
            .iter()
            .copied()
            .chain(kept.iter().copied())
            .collect()
    }

    /// What tells boards apart: each queue as one number, in ascending order, since queues in any
    /// order are the same to the solver.
    ///
    /// # Panics
    ///
    /// When a number does not fit in the type it is turned into.
    fn board_key(board: &Board) -> Vec<usize> {
        let codes: Vec<_> = board
            .queues
            .iter()
            .map(|queue| positional_number(queue, MAX_KINDS + 1))
            .collect();
        sorted_items(&codes, |code| {
            i64::try_from(code).expect("the number fits in an i64")
        })
    }

    /// Pours that sort a board's queues, or nothing when the solver finds none.
    fn found_solution(board: &Board) -> Option<Vec<ListMove>> {
        depth_first_steps(
            board,
            MAX_SOLVER_BOARDS,
            &DepthFirstRules {
                steps: |node: &Board| Self::useful_pours(node),
                next_node: |node: &Board, pour| Self::poured_board(node, pour),
                is_goal: |node: &Board| Self::is_sorted(node),
                key: |node: &Board| Self::board_key(node),
            },
        )
    }

    /// Pours that sort the queues from here, or nothing when the solver finds none. Not always the
    /// fewest.
    #[must_use]
    pub fn solution(&self) -> Option<Vec<ListMove>> {
        Self::found_solution(&self.board)
    }

    /// Whether a queue is full of one kind.
    fn is_filled(queue: &[usize], queue_size: usize) -> bool {
        trailing_run_length(queue) == queue_size
    }

    /// Whether every queue is empty or full of one kind.
    fn is_sorted(board: &Board) -> bool {
        board
            .queues
            .iter()
            .all(|queue| queue.is_empty() || Self::is_filled(queue, board.queue_size))
    }

    /// Every pour the rules allow, by the queue it is from and then the one it is to.
    fn allowed_pours(board: &Board) -> Vec<ListMove> {
        let count = board.queues.len();
        let pours: Vec<_> = (0..count * count)
            .map(|place| Self::tried_pour(board, place / count, place % count))
            .collect();
        pours
            .iter()
            .copied()
            .filter(|&pour| pour.count > 0)
            .collect()
    }

    /// A pour with the items it would move, which are none when it is not allowed.
    fn tried_pour(board: &Board, from: usize, to: usize) -> ListMove {
        let count = Self::pourable_count(board, from, to);
        ListMove { from, to, count }
    }

    fn settled_status(board: &Board) -> Status {
        if Self::is_sorted(board) {
            return Status::Solved;
        }
        let pours = Self::allowed_pours(board);
        if pours.is_empty() {
            return Status::Stuck;
        }
        Status::Playing
    }
}

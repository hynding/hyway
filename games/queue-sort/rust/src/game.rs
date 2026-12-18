use hyway_core::math::random::Rng;

use crate::deal::deal;
use crate::options::assert_queue_size;
use crate::queues::{
    allowed_pours, is_complete, is_sorted, move_items, pourable_run, selectable_run,
};
use crate::solver::find_solution;
use crate::{Event, Item, Options, Pour, Poured, Status};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct GameState {
    pub queue_size: usize,
    /// The items in each queue, bottom first: the last item is the top.
    pub queues: Vec<Vec<Item>>,
    /// The queues as dealt, for restart.
    pub start: Vec<Vec<Item>>,
    /// Every pour since the start, oldest first, for undo.
    pub history: Vec<Poured>,
    /// The queue whose top run is picked up, if any.
    pub selected: Option<usize>,
    pub moves: u32,
    pub status: Status,
}

fn status_of(queues: &[Vec<Item>], queue_size: usize) -> Status {
    if is_sorted(queues, queue_size) {
        Status::Solved
    } else if allowed_pours(queues, queue_size).is_empty() {
        Status::Stuck
    } else {
        Status::Playing
    }
}

impl GameState {
    /// A game on the given queues, each listed bottom first.
    ///
    /// # Panics
    /// On a queue size out of range, no queues, or a queue holding more than the queue size.
    #[must_use]
    pub fn from_queues(queues: Vec<Vec<Item>>, queue_size: usize) -> Self {
        assert_queue_size(queue_size);
        assert!(!queues.is_empty(), "there must be at least one queue");
        assert!(
            queues.iter().all(|queue| queue.len() <= queue_size),
            "every queue must fit the queue size"
        );
        let status = status_of(&queues, queue_size);
        Self {
            queue_size,
            start: queues.clone(),
            queues,
            history: Vec::new(),
            selected: None,
            moves: 0,
            status,
        }
    }

    /// Shuffles every item into one full queue per kind, then adds the empty queues. The deal has
    /// no complete queue and the solver can sort it.
    ///
    /// # Panics
    /// On invalid options; see `Options::validate`.
    pub fn new(options: Options, rng: &mut impl Rng) -> Self {
        options.validate();
        Self::from_queues(deal(&options, rng), options.queue_size)
    }

    /// True when the top run of `from` can pour onto `to`.
    #[must_use]
    pub fn can_pour(&self, from: usize, to: usize) -> bool {
        pourable_run(&self.queues, self.queue_size, Pour { from, to }).is_some()
    }

    /// True when the queue is full of one kind.
    #[must_use]
    pub fn is_queue_complete(&self, queue: usize) -> bool {
        self.queues
            .get(queue)
            .is_some_and(|items| is_complete(items, self.queue_size))
    }

    /// Pours that sort the queues from here, or `None` when the solver finds none.
    #[must_use]
    pub fn solve(&self) -> Option<Vec<Pour>> {
        find_solution(&self.queues, self.queue_size)
    }

    fn settled_events(&self, poured: Poured) -> Vec<Event> {
        let mut events = Vec::new();
        if self.is_queue_complete(poured.to) {
            events.push(Event::Fill {
                queue: poured.to,
                item: poured.item,
            });
        }
        match self.status {
            Status::Solved => events.push(Event::Solve),
            Status::Stuck => events.push(Event::Stuck),
            Status::Playing => {}
        }
        events
    }

    /// Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching
    /// items, and a complete queue can't pour; any other pour is rejected and changes only the selection.
    pub fn pour(&mut self, from: usize, to: usize) -> Vec<Event> {
        self.selected = None;
        let pour = Pour { from, to };
        let Some(run) = pourable_run(&self.queues, self.queue_size, pour) else {
            return vec![Event::Reject(pour)];
        };
        let poured = Poured {
            from,
            to,
            item: run.item,
            count: run.count,
        };
        move_items(&mut self.queues, poured);
        self.history.push(poured);
        self.moves += 1;
        self.status = status_of(&self.queues, self.queue_size);
        let mut events = vec![Event::Pour(poured)];
        events.extend(self.settled_events(poured));
        events
    }

    /// With nothing selected, selects a queue that can pour (not empty or complete). Selecting it
    /// again deselects it; selecting another queue pours the selected one into it.
    pub fn select_queue(&mut self, queue: usize) -> Vec<Event> {
        match self.selected {
            Some(selected) if selected == queue => {
                self.selected = None;
                vec![Event::Deselect { queue }]
            }
            Some(selected) => self.pour(selected, queue),
            None => match selectable_run(&self.queues, self.queue_size, queue) {
                Some(run) => {
                    self.selected = Some(queue);
                    vec![Event::Select {
                        queue,
                        count: run.count,
                    }]
                }
                None => Vec::new(),
            },
        }
    }

    /// Takes back the last pour and clears the selection; with no pours, only clears the selection.
    pub fn undo(&mut self) -> Vec<Event> {
        self.selected = None;
        let Some(last) = self.history.pop() else {
            return Vec::new();
        };
        move_items(
            &mut self.queues,
            Poured {
                from: last.to,
                to: last.from,
                ..last
            },
        );
        self.moves -= 1;
        self.status = status_of(&self.queues, self.queue_size);
        vec![Event::Undo(last)]
    }

    /// Goes back to the queues as dealt, with no moves.
    pub fn restart(&mut self) {
        *self = Self::from_queues(self.start.clone(), self.queue_size);
    }
}

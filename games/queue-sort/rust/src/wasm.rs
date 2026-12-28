//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::too_many_arguments,
    reason = "wasm-bindgen exports take flat values, not an options struct"
)]

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Event, GameState, ListMove, Options, Status};

fn flat_usize(each: usize) -> f64 {
    f64::from(u32::try_from(each).expect("the number fits in a u32"))
}

/// How many items there are, then each.
fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
    flat.push(flat_usize(items.len()));
    for each in items {
        push(flat, *each);
    }
}

fn push_list_move(flat: &mut Vec<f64>, each: ListMove) {
    flat.push(flat_usize(each.from));
    flat.push(flat_usize(each.to));
    flat.push(flat_usize(each.count));
}

fn push_event(flat: &mut Vec<f64>, event: &Event) {
    match event {
        Event::Select { queue, count } => {
            flat.extend([0.0, flat_usize(*queue), flat_usize(*count)]);
        }
        Event::Deselect { queue } => {
            flat.extend([1.0, flat_usize(*queue)]);
        }
        Event::Pour { from, to, count } => {
            flat.extend([2.0, flat_usize(*from), flat_usize(*to), flat_usize(*count)]);
        }
        Event::Reject { from, to } => {
            flat.extend([3.0, flat_usize(*from), flat_usize(*to)]);
        }
        Event::Undo { from, to, count } => {
            flat.extend([4.0, flat_usize(*from), flat_usize(*to), flat_usize(*count)]);
        }
        Event::Fill { queue } => {
            flat.extend([5.0, flat_usize(*queue)]);
        }
        Event::Solve => {
            flat.push(6.0);
        }
        Event::Stuck => {
            flat.push(7.0);
        }
    }
}

/// Each event as its place among the game's events, then what it carries.
fn flat_events(events: &[Event]) -> Vec<f64> {
    let mut flat = Vec::new();
    for event in events {
        push_event(&mut flat, event);
    }
    flat
}

#[wasm_bindgen(js_name = QueueSortGame)]
pub struct Game {
    state: GameState,
}

#[wasm_bindgen(js_class = QueueSortGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, queue_size: usize, kinds: usize, empty_queues: usize) -> Game {
        let options = Options {
            queue_size,
            kinds,
            empty_queues,
        };
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(options, &mut rng);
        Game { state }
    }

    /// Items one queue holds.
    #[must_use]
    pub fn queue_size(&self) -> usize {
        self.state.board.queue_size
    }

    /// As one flat array, each list after its length. The items in each queue, bottom first. An item is its kind, from 1 up.
    #[must_use]
    pub fn queues(&self) -> Vec<f64> {
        let shown = &self.state.board.queues;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(shown.len()));
        for each in shown {
            flat.push(flat_usize(each.len()));
            for each in each {
                flat.push(flat_usize(*each));
            }
        }
        numbers
    }

    /// `undefined` when there is none. The queue whose top run is picked up, if any.
    #[must_use]
    pub fn selected(&self) -> Option<usize> {
        self.state.selected
    }

    #[must_use]
    pub fn moves(&self) -> usize {
        self.state.history.len()
    }

    /// `"playing"`, `"solved"` or `"stuck"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Playing => "playing",
            Status::Solved => "solved",
            Status::Stuck => "stuck",
        }
        .to_string()
    }

    /// With nothing selected, selects a queue that can pour (not empty or complete). Selecting it
    /// again deselects it; selecting another queue pours the selected one into it.
    pub fn select_queue(&mut self, queue: usize) -> Vec<f64> {
        flat_events(&self.state.select_queue(queue))
    }

    /// Pours the whole top run of `from` onto `to`. It must fit, onto an empty queue or matching
    /// items, and a complete queue can't pour; any other pour is rejected and changes only the
    /// selection.
    pub fn pour(&mut self, from: usize, to: usize) -> Vec<f64> {
        flat_events(&self.state.pour(from, to))
    }

    /// Takes back the last pour and clears the selection; with no pours, only clears the selection.
    pub fn undo(&mut self) -> Vec<f64> {
        flat_events(&self.state.undo())
    }

    /// Goes back to the queues as dealt, with no moves.
    pub fn restart(&mut self) {
        self.state.restart();
    }

    /// As one flat array, each list after its length. Pours that sort the queues from here, or nothing when the solver finds none. Not always the
    /// fewest.
    #[must_use]
    pub fn solution(&self) -> Vec<f64> {
        let shown = &self.state.solution();
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        if let Some(each) = shown {
            flat.push(1.0);
            push_each(flat, each, push_list_move);
        } else {
            flat.push(0.0);
        }
        numbers
    }
}

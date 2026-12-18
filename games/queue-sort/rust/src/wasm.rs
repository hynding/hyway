//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API: typed arrays for the
//! queues and JSON text for events, in the same shape as the TypeScript `GameEvent`s.
#![expect(
    clippy::cast_possible_truncation,
    reason = "queue indices are below the number of queues, which is at most MAX_KINDS + MAX_EMPTY_QUEUES"
)]

use wasm_bindgen::prelude::*;

use crate::{Event, GameState, Options, Pour, Poured, SeededRng, Status};

/// Marks an empty slot in `QueueSort::slots`.
const EMPTY_SLOT: u8 = u8::MAX;

fn poured_json(kind: &str, poured: &Poured) -> String {
    format!(
        r#"{{"type":"{kind}","from":{},"to":{},"item":{},"count":{}}}"#,
        poured.from, poured.to, poured.item, poured.count
    )
}

fn event_json(event: &Event) -> String {
    match event {
        Event::Select { queue, count } => {
            format!(r#"{{"type":"select","queue":{queue},"count":{count}}}"#)
        }
        Event::Deselect { queue } => format!(r#"{{"type":"deselect","queue":{queue}}}"#),
        Event::Pour(poured) => poured_json("pour", poured),
        Event::Undo(poured) => poured_json("undo", poured),
        Event::Reject(Pour { from, to }) => {
            format!(r#"{{"type":"reject","from":{from},"to":{to}}}"#)
        }
        Event::Fill { queue, item } => {
            format!(r#"{{"type":"fill","queue":{queue},"item":{item}}}"#)
        }
        Event::Solve => r#"{"type":"solve"}"#.to_string(),
        Event::Stuck => r#"{"type":"stuck"}"#.to_string(),
    }
}

fn events_json(events: &[Event]) -> String {
    let items: Vec<String> = events.iter().map(event_json).collect();
    format!("[{}]", items.join(","))
}

#[wasm_bindgen]
pub struct QueueSort {
    state: GameState,
    options: Options,
    rng: SeededRng,
}

#[wasm_bindgen]
impl QueueSort {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> QueueSort {
        let mut rng = SeededRng::new(u64::from(seed));
        let options = Options::default();
        let state = GameState::new(options, &mut rng);
        QueueSort {
            state,
            options,
            rng,
        }
    }

    /// Deals a new game with these options.
    ///
    /// # Panics
    /// On invalid options; see `Options::validate`.
    #[expect(
        clippy::too_many_arguments,
        reason = "the flat wasm API takes the three options as plain numbers"
    )]
    pub fn new_game(&mut self, queue_size: usize, kinds: usize, empty_queues: usize) {
        self.options = Options {
            queue_size,
            kinds,
            empty_queues,
        };
        self.state = GameState::new(self.options, &mut self.rng);
    }

    #[must_use]
    pub fn queue_size(&self) -> usize {
        self.state.queue_size
    }

    #[must_use]
    pub fn queue_count(&self) -> usize {
        self.state.queues.len()
    }

    /// `queue_count * queue_size` slots, queue by queue and bottom first; 255 is an empty slot.
    #[must_use]
    pub fn slots(&self) -> Vec<u8> {
        let size = self.state.queue_size;
        self.state
            .queues
            .iter()
            .flat_map(|queue| (0..size).map(|slot| queue.get(slot).copied().unwrap_or(EMPTY_SLOT)))
            .collect()
    }

    /// The selected queue, or `undefined`.
    #[must_use]
    pub fn selected(&self) -> Option<u32> {
        self.state.selected.map(|queue| queue as u32)
    }

    #[must_use]
    pub fn moves(&self) -> u32 {
        self.state.moves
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

    /// Returns the events as JSON.
    pub fn select_queue(&mut self, queue: usize) -> String {
        events_json(&self.state.select_queue(queue))
    }

    /// Returns the events as JSON.
    pub fn pour(&mut self, from: usize, to: usize) -> String {
        events_json(&self.state.pour(from, to))
    }

    /// Returns the events as JSON.
    pub fn undo(&mut self) -> String {
        events_json(&self.state.undo())
    }

    pub fn restart(&mut self) {
        self.state.restart();
    }

    /// Flat `[from, to, ...]` pours that sort the queues, or `undefined` when the solver finds none.
    #[must_use]
    pub fn solve(&self) -> Option<Vec<u32>> {
        self.state.solve().map(|pours| {
            pours
                .iter()
                .flat_map(|pour| [pour.from as u32, pour.to as u32])
                .collect()
        })
    }
}

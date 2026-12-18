use std::collections::HashSet;

use crate::constants::MAX_SOLVER_STATES;
use crate::queues::{allowed_pours, is_sorted, move_items};
use crate::{Item, Pour, Poured};

/// Queues in any order are the same arrangement, so the key sorts them.
fn arrangement_key(queues: &[Vec<Item>]) -> String {
    let mut parts: Vec<String> = queues
        .iter()
        .map(|queue| {
            queue
                .iter()
                .map(ToString::to_string)
                .collect::<Vec<_>>()
                .join(",")
        })
        .collect();
    parts.sort();
    parts.join("|")
}

/// Pours worth trying: never a whole one-kind queue into an empty one, and only into the first empty queue.
fn is_useful_pour(queues: &[Vec<Item>], pour: &Poured, first_empty: Option<usize>) -> bool {
    if !queues[pour.to].is_empty() {
        return true;
    }
    Some(pour.to) == first_empty && pour.count < queues[pour.from].len()
}

/// Useful pours, onto matching items first and then into the empty queue.
fn candidate_pours(queues: &[Vec<Item>], queue_size: usize) -> Vec<Poured> {
    let first_empty = queues.iter().position(Vec::is_empty);
    let (onto_items, into_empty): (Vec<Poured>, Vec<Poured>) = allowed_pours(queues, queue_size)
        .into_iter()
        .filter(|pour| is_useful_pour(queues, pour, first_empty))
        .partition(|pour| !queues[pour.to].is_empty());
    onto_items.into_iter().chain(into_empty).collect()
}

struct Search {
    queue_size: usize,
    visited: HashSet<String>,
    path: Vec<Pour>,
}

impl Search {
    fn run(&mut self, queues: &mut Vec<Vec<Item>>) -> bool {
        if is_sorted(queues, self.queue_size) {
            return true;
        }
        let key = arrangement_key(queues);
        if self.visited.contains(&key) || self.visited.len() >= MAX_SOLVER_STATES {
            return false;
        }
        self.visited.insert(key);
        for pour in candidate_pours(queues, self.queue_size) {
            move_items(queues, pour);
            self.path.push(Pour {
                from: pour.from,
                to: pour.to,
            });
            if self.run(queues) {
                return true;
            }
            self.path.pop();
            move_items(
                queues,
                Poured {
                    from: pour.to,
                    to: pour.from,
                    ..pour
                },
            );
        }
        false
    }
}

/// A list of pours that sorts the queues, found depth first, or `None` when there is none or the
/// search looks at more than `MAX_SOLVER_STATES` arrangements. Not always the shortest.
pub fn find_solution(queues: &[Vec<Item>], queue_size: usize) -> Option<Vec<Pour>> {
    let mut search = Search {
        queue_size,
        visited: HashSet::new(),
        path: Vec::new(),
    };
    let mut current = queues.to_vec();
    search.run(&mut current).then_some(search.path)
}

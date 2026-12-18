use hyway_core::data_structures::arrays::shuffled_array;
use hyway_core::math::random::Rng;

use crate::constants::MAX_DEAL_ATTEMPTS;
use crate::queues::is_complete;
use crate::solver::find_solution;
use crate::{Item, Options};

/// Every item shuffled into full queues, one per kind, then the empty queues.
fn dealt_queues(options: &Options, rng: &mut impl Rng) -> Vec<Vec<Item>> {
    let items: Vec<Item> = (0..options.kinds)
        .flat_map(|kind| {
            let item =
                Item::try_from(kind).expect("kinds are at most MAX_KINDS, which fits an Item");
            std::iter::repeat_n(item, options.queue_size)
        })
        .collect();
    let shuffled = shuffled_array(&items, rng);
    shuffled
        .chunks(options.queue_size)
        .map(<[Item]>::to_vec)
        .chain(std::iter::repeat_n(Vec::new(), options.empty_queues))
        .collect()
}

fn is_playable(queues: &[Vec<Item>], queue_size: usize) -> bool {
    !queues.iter().any(|queue| is_complete(queue, queue_size))
        && find_solution(queues, queue_size).is_some()
}

/// Deals until no queue starts complete and the solver can sort the queues. After
/// `MAX_DEAL_ATTEMPTS` deals (only likely with one empty queue and many kinds), the last deal stands.
pub fn deal(options: &Options, rng: &mut impl Rng) -> Vec<Vec<Item>> {
    for _ in 1..MAX_DEAL_ATTEMPTS {
        let queues = dealt_queues(options, rng);
        if is_playable(&queues, options.queue_size) {
            return queues;
        }
    }
    dealt_queues(options, rng)
}

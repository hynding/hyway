use crate::{Item, Pour, Poured};

/// The items of one kind on top of a queue.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Run {
    pub item: Item,
    pub count: usize,
}

/// The run of equal items at the top of a queue, or `None` when it is empty.
pub fn top_run(queue: &[Item]) -> Option<Run> {
    let &item = queue.last()?;
    let count = queue
        .iter()
        .rev()
        .take_while(|&&other| other == item)
        .count();
    Some(Run { item, count })
}

/// True when the queue is full of one kind.
pub fn is_complete(queue: &[Item], queue_size: usize) -> bool {
    queue.len() == queue_size && queue.iter().all(|&item| Some(&item) == queue.first())
}

/// True when every queue is empty or complete.
pub fn is_sorted(queues: &[Vec<Item>], queue_size: usize) -> bool {
    queues
        .iter()
        .all(|queue| queue.is_empty() || is_complete(queue, queue_size))
}

/// The top run a queue can pour, or `None` when there is no such queue, or it is empty or complete.
pub fn selectable_run(queues: &[Vec<Item>], queue_size: usize, index: usize) -> Option<Run> {
    let queue = queues.get(index)?;
    if is_complete(queue, queue_size) {
        return None;
    }
    top_run(queue)
}

/// The run a pour would move, or `None` when the pour is not allowed: the source must hold items
/// and not be complete, and its whole top run must fit onto an empty queue or one with the same top.
pub fn pourable_run(queues: &[Vec<Item>], queue_size: usize, pour: Pour) -> Option<Run> {
    let run = selectable_run(queues, queue_size, pour.from)?;
    if pour.from == pour.to {
        return None;
    }
    let destination = queues.get(pour.to)?;
    if destination.len() + run.count > queue_size {
        return None;
    }
    match destination.last() {
        Some(&top) if top != run.item => None,
        _ => Some(run),
    }
}

/// Moves `count` items from the top of one queue onto another.
pub fn move_items(queues: &mut [Vec<Item>], poured: Poured) {
    let source = &mut queues[poured.from];
    source.truncate(source.len() - poured.count);
    queues[poured.to].extend(std::iter::repeat_n(poured.item, poured.count));
}

/// Every allowed pour and what it would move, by source then destination.
pub fn allowed_pours(queues: &[Vec<Item>], queue_size: usize) -> Vec<Poured> {
    (0..queues.len())
        .flat_map(|from| (0..queues.len()).map(move |to| Pour { from, to }))
        .filter_map(|pour| {
            pourable_run(queues, queue_size, pour).map(|run| Poured {
                from: pour.from,
                to: pour.to,
                item: run.item,
                count: run.count,
            })
        })
        .collect()
}

use std::collections::VecDeque;

use super::Direction;

/// Whether `next` may be buffered behind the pending turns in `queue`. Repeats and
/// reversals (relative to the last queued direction, or `current` when the queue is
/// empty) are rejected, as is a queue already holding `limit` turns.
#[must_use]
#[expect(
    clippy::too_many_arguments,
    reason = "shares its signature with isDirectionQueueable in hyway/core; an options struct is a breaking change in both languages"
)]
pub fn is_direction_queueable(
    queue: &VecDeque<Direction>,
    current: Direction,
    next: Direction,
    limit: usize,
) -> bool {
    let last = queue.back().copied().unwrap_or(current);
    next != last && next != last.opposite() && queue.len() < limit
}

use std::collections::VecDeque;

use super::Direction;

/// Buffers a turn behind pending ones. Repeats and reversals (relative to the last
/// buffered direction, or `current` when empty) are rejected, as is a full queue.
/// Returns whether the direction was queued.
pub fn queue_direction(queue: &mut VecDeque<Direction>, current: Direction, next: Direction, limit: usize) -> bool {
    let last = queue.back().copied().unwrap_or(current);
    if next == last || next == last.opposite() || queue.len() >= limit {
        return false;
    }
    queue.push_back(next);
    true
}

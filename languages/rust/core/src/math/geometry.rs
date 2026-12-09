use std::collections::VecDeque;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    Up,
    Down,
    Left,
    Right,
}

impl Direction {
    pub fn opposite(self) -> Self {
        match self {
            Self::Up => Self::Down,
            Self::Down => Self::Up,
            Self::Left => Self::Right,
            Self::Right => Self::Left,
        }
    }

    /// Per-step `(dx, dy)` offsets; y grows downward.
    pub fn delta(self) -> (i32, i32) {
        match self {
            Self::Up => (0, -1),
            Self::Down => (0, 1),
            Self::Left => (-1, 0),
            Self::Right => (1, 0),
        }
    }
}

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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn queues_turns_but_rejects_repeats_reversals_and_overflow() {
        let mut q = VecDeque::new();
        assert!(!queue_direction(&mut q, Direction::Right, Direction::Left, 2));
        assert!(queue_direction(&mut q, Direction::Right, Direction::Up, 2));
        assert!(!queue_direction(&mut q, Direction::Right, Direction::Down, 2));
        assert!(queue_direction(&mut q, Direction::Right, Direction::Left, 2));
        assert!(!queue_direction(&mut q, Direction::Right, Direction::Up, 2));
    }
}

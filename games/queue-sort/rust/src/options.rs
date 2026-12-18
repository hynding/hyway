use crate::constants::{
    MAX_EMPTY_QUEUES, MAX_KINDS, MAX_QUEUE_SIZE, MIN_EMPTY_QUEUES, MIN_KINDS, MIN_QUEUE_SIZE,
};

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

impl Options {
    /// Rejects options the game can't run with, in the same order as the TypeScript checks.
    ///
    /// # Panics
    /// With the same messages as the TypeScript `RangeError`s, e.g. "kinds must be between 2 and 12".
    pub fn validate(&self) {
        assert_queue_size(self.queue_size);
        assert!(
            (MIN_KINDS..=MAX_KINDS).contains(&self.kinds),
            "kinds must be between {MIN_KINDS} and {MAX_KINDS}"
        );
        assert!(
            (MIN_EMPTY_QUEUES..=MAX_EMPTY_QUEUES).contains(&self.empty_queues),
            "empty queues must be between {MIN_EMPTY_QUEUES} and {MAX_EMPTY_QUEUES}"
        );
    }
}

/// # Panics
/// When the queue size is out of range.
pub fn assert_queue_size(queue_size: usize) {
    assert!(
        (MIN_QUEUE_SIZE..=MAX_QUEUE_SIZE).contains(&queue_size),
        "queue size must be between {MIN_QUEUE_SIZE} and {MAX_QUEUE_SIZE}"
    );
}

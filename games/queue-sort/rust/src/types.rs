/// An item is its kind: 0 up to `kinds - 1`.
pub type Item = u8;

/// `Stuck` means no pour is possible and the queues are not sorted; undo still works.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Playing,
    Solved,
    Stuck,
}

/// A pour asked for: the top run of one queue onto another. Queues count from 0.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Pour {
    pub from: usize,
    pub to: usize,
}

/// A pour that happened: `count` items of kind `item` moved.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Poured {
    pub from: usize,
    pub to: usize,
    pub item: Item,
    pub count: usize,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Event {
    /// `count` is the length of the top run that would pour.
    Select {
        queue: usize,
        count: usize,
    },
    Deselect {
        queue: usize,
    },
    Pour(Poured),
    Reject(Pour),
    /// The pour that was taken back, as it was poured.
    Undo(Poured),
    /// A queue is full of one kind.
    Fill {
        queue: usize,
        item: Item,
    },
    Solve,
    Stuck,
}

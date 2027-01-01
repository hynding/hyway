use std::cmp::Ordering;
use std::collections::BinaryHeap;

/// An item in the queue; `order` counts the items added before it, which settles ties.
#[derive(Clone, Debug)]
struct Entry<Item> {
    item: Item,
    priority: f64,
    order: usize,
}

// The standard heap gives the greatest entry first, so the entry to take first is the greatest.
impl<Item> Ord for Entry<Item> {
    fn cmp(&self, other: &Self) -> Ordering {
        other
            .priority
            .total_cmp(&self.priority)
            .then_with(|| other.order.cmp(&self.order))
    }
}

impl<Item> PartialOrd for Entry<Item> {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl<Item> PartialEq for Entry<Item> {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other) == Ordering::Equal
    }
}

impl<Item> Eq for Entry<Item> {}

/// A queue that gives the item of the lowest priority first, and items of one priority in the order
/// they were added. A binary heap: adding and taking cost the logarithm of its size.
#[derive(Clone, Debug)]
pub struct PriorityQueue<Item> {
    heap: BinaryHeap<Entry<Item>>,
    added_count: usize,
}

impl<Item> Default for PriorityQueue<Item> {
    fn default() -> Self {
        Self {
            heap: BinaryHeap::new(),
            added_count: 0,
        }
    }
}

impl<Item> PriorityQueue<Item> {
    /// An empty queue.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// How many items wait in the queue.
    #[must_use]
    pub fn size(&self) -> usize {
        self.heap.len()
    }

    /// Adds an item.
    ///
    /// # Panics
    /// When the priority is not a number, with "priority must be a number".
    pub fn add(&mut self, item: Item, priority: f64) {
        assert!(!priority.is_nan(), "priority must be a number");
        self.heap.push(Entry {
            item,
            // Adding 0 turns -0 into 0, which the heap would tell apart.
            priority: priority + 0.0,
            order: self.added_count,
        });
        self.added_count += 1;
    }

    /// Takes the first item out of the queue; `None` when the queue is empty.
    pub fn take_first(&mut self) -> Option<Item> {
        self.heap.pop().map(|entry| entry.item)
    }
}

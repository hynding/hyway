/// Which items of a list clash with each other; a clash goes both ways. `getClashes` in hyway/core.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Clashes {
    count: usize,
    /// A row for each item, one after another.
    cells: Vec<bool>,
}

impl Clashes {
    /// The clashes that `is_clash` tells of, among `count` items.
    pub(super) fn new(count: usize, is_clash: impl Fn(usize, usize) -> bool) -> Self {
        let mut cells = vec![false; count * count];
        for item in 0..count {
            for other in 0..item {
                let clashes = is_clash(item, other);
                cells[item * count + other] = clashes;
                cells[other * count + item] = clashes;
            }
        }
        Self { count, cells }
    }

    /// Whether two items clash; one never clashes with itself.
    pub(super) fn has(&self, item: usize, other: usize) -> bool {
        self.cells[item * self.count + other]
    }
}

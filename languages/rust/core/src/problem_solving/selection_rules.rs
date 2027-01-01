/// What a greedy selection goes by.
#[derive(Clone, Copy, Debug)]
pub struct SelectionRules<Cost, Fits> {
    /// `cost(&item)`; the items of the lowest cost are looked at first.
    pub cost: Cost,
    /// Whether an item goes with those selected so far, `can_add(&selection, &item)`.
    pub can_add: Fits,
}

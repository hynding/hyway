/// The items from the lowest `place` to the highest; items in one place keep their order.
pub fn sorted_items<T: Copy>(items: &[T], place: impl Fn(T) -> i64) -> Vec<T> {
    let mut sorted = items.to_vec();
    sorted.sort_by_key(|&item| place(item));
    sorted
}

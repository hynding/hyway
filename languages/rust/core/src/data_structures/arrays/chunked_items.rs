/// The items in order, in lists of `size`; the last list holds what is left.
///
/// # Panics
/// When the size is 0, with "size must be at least 1".
pub fn chunked_items<T: Clone>(items: &[T], size: usize) -> Vec<Vec<T>> {
    assert!(size >= 1, "size must be at least 1");
    items.chunks(size).map(<[T]>::to_vec).collect()
}

use super::EqualRun;

/// Runs of equal neighbouring items that are at least `min_length` long, in order.
///
/// # Panics
/// When `min_length` is below 1, with "min length must be at least 1".
pub fn equal_runs<T: PartialEq>(items: &[T], min_length: usize) -> Vec<EqualRun> {
    assert!(min_length >= 1, "min length must be at least 1");
    let mut runs = Vec::new();
    let mut start = 0;
    for i in 1..=items.len() {
        if i < items.len() && items[i] == items[start] {
            continue;
        }
        if i - start >= min_length {
            runs.push(EqualRun {
                start,
                length: i - start,
            });
        }
        start = i;
    }
    runs
}

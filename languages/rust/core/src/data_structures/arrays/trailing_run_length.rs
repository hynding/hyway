/// How many equal items there are at the end of a list; 0 for an empty one.
pub fn trailing_run_length<T: PartialEq>(items: &[T]) -> usize {
    items
        .iter()
        .rev()
        .take_while(|&item| Some(item) == items.last())
        .count()
}

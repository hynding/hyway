/// Index of the first appearance of the item that appears most often, or `None` when the slice
/// is empty. A tie goes to the tied item that appears first.
pub fn most_frequent_index<T: PartialEq>(items: &[T]) -> Option<usize> {
    // In order of first appearance: (index of first appearance, count).
    let mut tallies: Vec<(usize, usize)> = Vec::new();
    for (index, item) in items.iter().enumerate() {
        match tallies.iter_mut().find(|(first, _)| items[*first] == *item) {
            Some((_, count)) => *count += 1,
            None => tallies.push((index, 1)),
        }
    }
    let mut best: Option<(usize, usize)> = None;
    for &(first, count) in &tallies {
        if best.is_none_or(|(_, best_count)| count > best_count) {
            best = Some((first, count));
        }
    }
    best.map(|(first, _)| first)
}

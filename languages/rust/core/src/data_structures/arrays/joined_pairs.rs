/// The items in order, in groups of one or two: from the start, an item and the one after it are
/// a pair when `is_joined` holds for them, and no item is in two pairs.
pub fn joined_pairs<T: Copy>(items: &[T], is_joined: impl Fn(T, T) -> bool) -> Vec<Vec<T>> {
    let mut groups = Vec::new();
    let mut rest = items;
    while let [first, others @ ..] = rest {
        match others {
            [second, after @ ..] if is_joined(*first, *second) => {
                groups.push(vec![*first, *second]);
                rest = after;
            }
            _ => {
                groups.push(vec![*first]);
                rest = others;
            }
        }
    }
    groups
}

use super::ListMove;

/// The lists after the last items of one have moved to the end of another, in the order they
/// were in.
///
/// # Panics
/// When there is no list at a place, or it has fewer items than are to move, with "cannot move 3
/// of 2 items".
#[must_use]
pub fn moved_items<T: Clone>(lists: &[Vec<T>], list_move: ListMove) -> Vec<Vec<T>> {
    let ListMove { from, to, count } = list_move;
    let source = &lists[from];
    assert!(
        count <= source.len(),
        "cannot move {count} of {} items",
        source.len()
    );
    let (kept, moving) = source.split_at(source.len() - count);
    let moved_list = |(place, list): (usize, &Vec<T>)| match place {
        _ if from == to => list.clone(),
        _ if place == from => kept.to_vec(),
        _ if place == to => [list.as_slice(), moving].concat(),
        _ => list.clone(),
    };
    lists.iter().enumerate().map(moved_list).collect()
}

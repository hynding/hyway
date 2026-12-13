/// Indices in `0..count` that are not in `occupied`, in ascending order.
pub fn unoccupied_indices(count: usize, occupied: impl IntoIterator<Item = usize>) -> Vec<usize> {
    let mut taken = vec![false; count];
    for i in occupied {
        if i < count {
            taken[i] = true;
        }
    }
    (0..count).filter(|&i| !taken[i]).collect()
}

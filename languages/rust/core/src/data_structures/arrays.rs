use crate::math::random::Rng;

/// Uniformly random element, or `None` when the slice is empty.
pub fn random_item<'a, T>(items: &'a [T], rng: &mut impl Rng) -> Option<&'a T> {
    if items.is_empty() {
        return None;
    }
    let i = ((rng.next_f64() * items.len() as f64) as usize).min(items.len() - 1);
    Some(&items[i])
}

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

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct MergedLineEntry<T> {
    pub value: T,
    /// Indices in the input line that produced this entry (two when merged).
    pub sources: Vec<usize>,
}

/// Packs a line toward its start, merging each adjacent mergeable pair at most once
/// (leading pairs first). Empty slots (`None`) are dropped. This is the 2048 slide
/// step, independent of the cell contents.
pub fn merged_line<T: Copy>(
    line: &[Option<T>],
    can_merge: impl Fn(&T, &T) -> bool,
    merge: impl Fn(&T, &T) -> T,
) -> Vec<MergedLineEntry<T>> {
    let items: Vec<(usize, T)> = line.iter().enumerate().filter_map(|(i, v)| v.map(|v| (i, v))).collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i < items.len() {
        let (ai, a) = items[i];
        match items.get(i + 1) {
            Some(&(bi, b)) if can_merge(&a, &b) => {
                out.push(MergedLineEntry { value: merge(&a, &b), sources: vec![ai, bi] });
                i += 2;
            }
            _ => {
                out.push(MergedLineEntry { value: a, sources: vec![ai] });
                i += 1;
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::math::random::SeededRng;

    #[test]
    fn merges_leading_pairs_once() {
        let line = [Some(2), Some(2), Some(2), Some(2)];
        let m = merged_line(&line, |a, b| a == b, |a, b| a + b);
        assert_eq!(m.iter().map(|e| e.value).collect::<Vec<_>>(), vec![4, 4]);
        assert_eq!(m[1].sources, vec![2, 3]);

        let line = [Some(2), None, Some(2), Some(2)];
        let m = merged_line(&line, |a, b| a == b, |a, b| a + b);
        assert_eq!(m.iter().map(|e| e.value).collect::<Vec<_>>(), vec![4, 2]);
    }

    #[test]
    fn unoccupied_and_random_item() {
        assert_eq!(unoccupied_indices(4, [1, 3]), vec![0, 2]);
        assert_eq!(random_item::<u8>(&[], &mut SeededRng::new(1)), None);
        assert!(random_item(&[1, 2, 3], &mut SeededRng::new(1)).is_some());
    }
}

use super::MergedLineEntry;

/// Packs a line toward its start, merging each adjacent mergeable pair at most once
/// (leading pairs first). Empty slots (`None`) are dropped. This is the 2048 slide
/// step, independent of the cell contents.
pub fn merged_line<T: Copy>(
    line: &[Option<T>],
    can_merge: impl Fn(&T, &T) -> bool,
    merge: impl Fn(&T, &T) -> T,
) -> Vec<MergedLineEntry<T>> {
    let items: Vec<(usize, T)> = line
        .iter()
        .enumerate()
        .filter_map(|(i, v)| v.map(|v| (i, v)))
        .collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i < items.len() {
        let (ai, a) = items[i];
        match items.get(i + 1) {
            Some(&(bi, b)) if can_merge(&a, &b) => {
                out.push(MergedLineEntry {
                    value: merge(&a, &b),
                    sources: vec![ai, bi],
                });
                i += 2;
            }
            _ => {
                out.push(MergedLineEntry {
                    value: a,
                    sources: vec![ai],
                });
                i += 1;
            }
        }
    }
    out
}

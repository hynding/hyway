use crate::math::random::Rng;

/// Uniformly random element, or `None` when the slice is empty.
pub fn random_item<'a, T>(items: &'a [T], rng: &mut impl Rng) -> Option<&'a T> {
    if items.is_empty() {
        return None;
    }
    let i = ((rng.next_f64() * items.len() as f64) as usize).min(items.len() - 1);
    Some(&items[i])
}

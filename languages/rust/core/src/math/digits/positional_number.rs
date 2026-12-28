/// The number its digits write in a base, the highest digit first; 0 for no digits.
///
/// # Panics
/// In a debug build, when the number does not fit.
#[must_use]
pub fn positional_number(digits: &[usize], base: usize) -> usize {
    digits
        .iter()
        .fold(0, |number, &digit| number * base + digit)
}

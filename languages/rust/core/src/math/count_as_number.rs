/// A count as the number hyway/core has it as.
#[expect(
    clippy::cast_precision_loss,
    reason = "an f64 holds every count below 2^53 exactly, more than memory holds items"
)]
pub(crate) fn count_as_number(count: usize) -> f64 {
    count as f64
}

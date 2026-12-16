/// Starts at `start`, moves by `step` per count, and never passes `limit`
/// (works for both rising and falling ramps).
#[must_use]
#[expect(
    clippy::too_many_arguments,
    reason = "shares its signature with getRampedNumber in hyway/core; an options struct is a breaking change in both languages"
)]
pub fn ramped_number(start: i64, limit: i64, step: i64, count: i64) -> i64 {
    let value = start.saturating_add(step.saturating_mul(count));
    if step < 0 {
        value.max(limit)
    } else {
        value.min(limit)
    }
}

/// Starts at `start`, moves by `step` per count, and never passes `limit`
/// (works for both rising and falling ramps).
pub fn ramped_number(start: i64, limit: i64, step: i64, count: i64) -> i64 {
    let value = start.saturating_add(step.saturating_mul(count));
    if step < 0 {
        value.max(limit)
    } else {
        value.min(limit)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_at_limit() {
        assert_eq!(ramped_number(140, 60, -4, 5), 120);
        assert_eq!(ramped_number(140, 60, -4, 100), 60);
        assert_eq!(ramped_number(1, 10, 3, 100), 10);
    }
}

use super::{assert_at_least, assert_between};
use crate::math::count_as_number;

/// Panics unless `count` is at least 1, as [`assert_at_least`] does, and at most `total`, with
/// "<name> must be between 1 and <total>".
pub(crate) fn assert_part_count(count: usize, total: usize, name: &str) {
    assert_at_least(count, 1, name);
    assert_between(count_as_number(count), (1.0, count_as_number(total)), name);
}

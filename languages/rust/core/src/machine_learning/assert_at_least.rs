/// Panics with "<name> must be a whole number of at least <min>" when `value` is below `min`.
pub(crate) fn assert_at_least(value: usize, min: usize, name: &str) {
    assert!(
        value >= min,
        "{name} must be a whole number of at least {min}"
    );
}

/// Panics with "<name> must be above 0" unless `value` is.
pub(crate) fn assert_positive(value: f64, name: &str) {
    assert!(value > 0.0, "{name} must be above 0");
}

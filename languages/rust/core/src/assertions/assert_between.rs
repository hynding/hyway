use crate::data_formats::json::number_text;

/// Panics with "<name> must be between <low> and <high>" unless `value` is, ends included.
pub(crate) fn assert_between(value: f64, (low, high): (f64, f64), name: &str) {
    assert!(
        (low..=high).contains(&value),
        "{name} must be between {} and {}",
        number_text(low),
        number_text(high)
    );
}

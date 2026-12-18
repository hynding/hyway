use crate::data_formats::json::number_text;

/// A number written as YAML: integers as they are, floats so they read back as floats
/// (`.inf`, `-0.0`, `1.e+21`).
pub(super) fn yaml_number_text(value: f64) -> String {
    if value.is_nan() {
        return ".nan".to_string();
    }
    if value.is_infinite() {
        return if value > 0.0 { ".inf" } else { "-.inf" }.to_string();
    }
    if value == 0.0 && value.is_sign_negative() {
        return "-0.0".to_string();
    }
    let text = number_text(value);
    // `1e+21` would read back as a string in YAML 1.1, so the exponent gets a point before it.
    match text.split_once('e') {
        Some((mantissa, exponent)) if !mantissa.contains('.') => format!("{mantissa}.e{exponent}"),
        _ => text,
    }
}

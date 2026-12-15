/// Most digits before the point that JavaScript writes without an exponent.
const MAX_FIXED_EXPONENT: i32 = 21;
/// Lowest decimal exponent that JavaScript writes as `0.000…` instead of with an exponent.
const MIN_FIXED_EXPONENT: i32 = -6;

/// A number as JavaScript's `String(value)` writes it: shortest round-trip digits,
/// exponent form below 1e-6 and from 1e21, and `NaN`, `Infinity`, `-Infinity`.
pub fn number_text(value: f64) -> String {
    if value.is_nan() {
        return "NaN".to_string();
    }
    if value.is_infinite() {
        return if value > 0.0 { "Infinity" } else { "-Infinity" }.to_string();
    }
    if value == 0.0 {
        return "0".to_string();
    }
    let sign = if value < 0.0 { "-" } else { "" };
    let (digits, exponent) = shortest_digits(value.abs());
    format!("{sign}{}", place_point(&digits, exponent))
}

// The shortest digits that read back as `value` and the position of the point after the
// first digit: 1234.5 gives ("12345", 4).
fn shortest_digits(value: f64) -> (String, i32) {
    let scientific = format!("{value:e}");
    let (mantissa, exponent) = scientific.split_once('e').expect("{:e} always writes an exponent");
    let digits: String = mantissa.chars().filter(char::is_ascii_digit).collect();
    let exponent: i32 = exponent.parse().expect("{:e} writes an integer exponent");
    (digits, exponent + 1)
}

// Follows Number::toString in the ECMAScript specification, where `point` is n.
fn place_point(digits: &str, point: i32) -> String {
    let length = digits.len() as i32;
    if length <= point && point <= MAX_FIXED_EXPONENT {
        return format!("{digits}{}", "0".repeat((point - length) as usize));
    }
    if 0 < point && point <= MAX_FIXED_EXPONENT {
        let (whole, fraction) = digits.split_at(point as usize);
        return format!("{whole}.{fraction}");
    }
    if MIN_FIXED_EXPONENT < point && point <= 0 {
        return format!("0.{}{digits}", "0".repeat((-point) as usize));
    }
    let exponent = point - 1;
    let exponent_sign = if exponent < 0 { '-' } else { '+' };
    let (first, rest) = digits.split_at(1);
    let mantissa = if rest.is_empty() { first.to_string() } else { format!("{first}.{rest}") };
    format!("{mantissa}e{exponent_sign}{}", exponent.abs())
}

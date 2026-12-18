//! YAML 1.2 core schema: how a plain scalar's text becomes null, a boolean, a number or a string.

use crate::data_formats::json::JsonValue;

const NULL_TEXTS: [&str; 5] = ["", "~", "null", "Null", "NULL"];
const TRUE_TEXTS: [&str; 3] = ["true", "True", "TRUE"];
const FALSE_TEXTS: [&str; 3] = ["false", "False", "FALSE"];

/// Which integer forms are read: implicit scalars allow `0o` and `0x` (unsigned) and decimals;
/// an explicit `!!int` tag also allows `0b` and signs on every form.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum IntegerForms {
    Implicit,
    Explicit,
}

/// A plain scalar's value: null, a boolean, a finite number or else the text itself.
pub(super) fn resolved_scalar(text: &str) -> JsonValue {
    if is_null_scalar(text) {
        return JsonValue::Null;
    }
    if let Some(flag) = boolean_scalar(text) {
        return JsonValue::Bool(flag);
    }
    let number = integer_scalar(text, IntegerForms::Implicit).or_else(|| float_scalar(text));
    number.map_or_else(|| JsonValue::String(text.to_string()), JsonValue::Number)
}

pub(super) fn is_null_scalar(text: &str) -> bool {
    NULL_TEXTS.contains(&text)
}

/// The boolean `text` spells, or `None`.
pub(super) fn boolean_scalar(text: &str) -> Option<bool> {
    if TRUE_TEXTS.contains(&text) {
        return Some(true);
    }
    if FALSE_TEXTS.contains(&text) {
        return Some(false);
    }
    None
}

/// The finite integer `text` spells in the given forms, or `None`.
pub(super) fn integer_scalar(text: &str, forms: IntegerForms) -> Option<f64> {
    let (sign, unsigned) = split_sign(text);
    let (radix, digits) = match unsigned.get(..2) {
        Some("0b") => (2, &unsigned[2..]),
        Some("0o") => (8, &unsigned[2..]),
        Some("0x") => (16, &unsigned[2..]),
        _ => (10, unsigned),
    };
    let is_prefixed = radix != 10;
    if digits.is_empty() || !digits.chars().all(|ch| ch.is_digit(radix)) {
        return None;
    }
    if forms == IntegerForms::Implicit && (radix == 2 || (is_prefixed && sign.is_some())) {
        return None;
    }
    let magnitude = digits.chars().fold(0.0_f64, |value, ch| {
        value * f64::from(radix) + f64::from(ch.to_digit(radix).unwrap_or(0))
    });
    let magnitude = if radix == 10 {
        digits.parse::<f64>().ok()?
    } else {
        magnitude
    };
    let value = if sign == Some('-') {
        -magnitude
    } else {
        magnitude
    };
    value.is_finite().then_some(value)
}

/// The number `text` spells as a float (including .inf and .nan), or `None` when it overflows.
pub(super) fn float_scalar(text: &str) -> Option<f64> {
    if !is_float_text(text) {
        return None;
    }
    let lower = text.to_lowercase();
    let (sign, unsigned) = split_sign(&lower);
    let negative = sign == Some('-');
    if unsigned == ".inf" {
        return Some(if negative {
            f64::NEG_INFINITY
        } else {
            f64::INFINITY
        });
    }
    if unsigned == ".nan" {
        return Some(f64::NAN);
    }
    let magnitude: f64 = unsigned.parse().ok()?;
    let value = if negative { -magnitude } else { magnitude };
    value.is_finite().then_some(value)
}

fn split_sign(text: &str) -> (Option<char>, &str) {
    match text.chars().next() {
        Some(sign @ ('-' | '+')) => (Some(sign), &text[1..]),
        _ => (None, text),
    }
}

// [-+]?[0-9]+(\.[0-9]*)?([eE][-+]?[0-9]+)? | [-+]?\.[0-9]+([eE][-+]?[0-9]+)?
// | [-+]?\.(inf|Inf|INF) | \.(nan|NaN|NAN)
fn is_float_text(text: &str) -> bool {
    if matches!(text, ".nan" | ".NaN" | ".NAN") {
        return true;
    }
    let (_, unsigned) = split_sign(text);
    if matches!(unsigned, ".inf" | ".Inf" | ".INF") {
        return true;
    }
    let (mantissa, exponent) = match unsigned.find(['e', 'E']) {
        Some(index) => (&unsigned[..index], Some(&unsigned[index + 1..])),
        None => (unsigned, None),
    };
    is_float_mantissa(mantissa) && exponent.is_none_or(is_exponent)
}

fn is_float_mantissa(mantissa: &str) -> bool {
    let (whole, fraction) = match mantissa.split_once('.') {
        Some((whole, fraction)) => (whole, Some(fraction)),
        None => (mantissa, None),
    };
    let is_digits = |part: &str| part.chars().all(|ch| ch.is_ascii_digit());
    match fraction {
        None => !whole.is_empty() && is_digits(whole),
        Some(fraction) if whole.is_empty() => !fraction.is_empty() && is_digits(fraction),
        Some(fraction) => is_digits(whole) && is_digits(fraction),
    }
}

fn is_exponent(exponent: &str) -> bool {
    let (_, digits) = split_sign(exponent);
    !digits.is_empty() && digits.chars().all(|ch| ch.is_ascii_digit())
}

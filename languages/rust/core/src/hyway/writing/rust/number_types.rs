//! What the names of Rust's number types say of them, and how a number of one becomes another.

use crate::hyway::writing::{refusal, Written};

const SIZE: &str = "size";
/// The widest whole numbers that every one of has its own number with a fraction.
const EXACT_BITS: u32 = 32;

/// A whole number type: whether it is signed, and its width in bits; none for `size`, which is
/// neither wider nor narrower than any other.
#[derive(Debug, Clone, Copy)]
struct Whole {
    is_signed: bool,
    bits: Option<u32>,
}

fn whole(type_name: &str) -> Option<Whole> {
    let is_signed = type_name.starts_with('i');
    let width = type_name.strip_prefix(['i', 'u'])?;
    let bits = width.parse().ok();
    (width == SIZE || bits.is_some()).then_some(Whole { is_signed, bits })
}

/// Whether the type holds whole numbers alone.
pub fn is_whole(type_name: &str) -> bool {
    whole(type_name).is_some()
}

/// Whether the type is a number with a fractional part, which Rust never reads whole digits as.
pub fn is_fractional(type_name: &str) -> bool {
    let width = type_name.strip_prefix('f');
    width.is_some_and(|width| width.parse::<u32>().is_ok())
}

/// The type two numbers are worked or compared in: one with a fraction where either has one, and
/// otherwise the first, or the second where the first is not known.
pub fn shared_type(first: String, second: String) -> String {
    let is_second = is_fractional(&second) && !is_fractional(&first);
    if first.is_empty() || is_second {
        second
    } else {
        first
    }
}

/// Whether every `from` is a `to`, so that `to::from` turns one into the other.
fn is_lossless(from: Whole, to: Whole) -> bool {
    let is_wider = from.bits.zip(to.bits).is_some_and(|(from, to)| from < to);
    is_wider && (from.is_signed == to.is_signed || !from.is_signed)
}

fn checked(value: &str, to: &str) -> String {
    let article = if to.starts_with('i') { "an" } else { "a" };
    format!("{to}::try_from({value}).expect(\"the number fits in {article} {to}\")")
}

/// A whole number as one with a fraction, by way of 32 bits where it is kept in more.
fn with_fraction(value: &str, from: Whole, to: &str) -> String {
    if from.bits.is_some_and(|bits| bits <= EXACT_BITS) {
        return format!("{to}::from({value})");
    }
    let exact = if from.is_signed { "i32" } else { "u32" };
    format!("{to}::from({})", checked(value, exact))
}

/// `value`, a `from`, as a `to`: with `from` where every value fits and `try_from` where one might
/// not, by way of 32 bits where a whole number of more gets a fraction. Unchanged when either type is
/// not known or they are the same. Fails for a number with a fraction as a whole one, since nothing
/// says how to round it.
pub fn converted(value: String, from: &str, to: &str) -> Written {
    if from.is_empty() || to.is_empty() || from == to {
        return Ok(value);
    }
    let Some(source) = whole(from) else {
        return Err(refusal(format!(
            "hyway cannot turn {from} into {to} in rust yet"
        )));
    };
    Ok(match whole(to) {
        None => with_fraction(&value, source, to),
        Some(target) if is_lossless(source, target) => format!("{to}::from({value})"),
        Some(_) => checked(&value, to),
    })
}

/// Whether the text is a number without a point.
pub fn is_whole_digits(text: &str) -> bool {
    let digits = text.strip_prefix('-').unwrap_or(text);
    digits.bytes().all(|byte| byte.is_ascii_digit())
}

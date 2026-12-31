use super::captures::{captures, Part};
use super::parsed_expression::{boxed, call};
use super::{masked, parts, sides};
use crate::hyway::{HywayExpression, HywayMathOperator, HywayPick};
use Part::{Every, Is, Longest, OneOf};

const OF: &str = " of ";
const SMALLER: &str = "smaller";
/// The phrases that take one list, so that a comma after them is that of the call which gives it.
const LIST_PARTS: [&str; 3] = ["first", "last", "length"];
/// The operators of one binding strength; the last one in a text is worked out last.
const SUMS: [HywayMathOperator; 2] = [HywayMathOperator::Plus, HywayMathOperator::Minus];
const PRODUCTS: [HywayMathOperator; 4] = [
    HywayMathOperator::Times,
    HywayMathOperator::Over,
    HywayMathOperator::DividedDownBy,
    HywayMathOperator::Modulo,
];

/// Reads the last of `operators` in the first `length` bytes of `text`, with what stands on each
/// side of it.
fn math(text: &str, operators: &[HywayMathOperator], length: usize) -> Option<HywayExpression> {
    let read = masked(text);
    let (at, operator) = operators
        .iter()
        .filter_map(|operator| {
            let place = read[..length].rfind(&format!(" {} ", operator.words()))?;
            Some((place, *operator))
        })
        .max_by_key(|(place, _)| *place)?;
    Some(HywayExpression::Math {
        operator,
        left: boxed(&text[..at]),
        right: boxed(&text[at + operator.words().len() + 2..]),
    })
}

/// Reads the last sum in the first `length` bytes of `text`, or the last product when it has none.
fn sum_or_product(text: &str, length: usize) -> Option<HywayExpression> {
    math(text, &SUMS, length).or_else(|| math(text, &PRODUCTS, length))
}

/// Reads `smaller of a and b` and `larger of a and b`.
fn pick(text: &str) -> Option<HywayExpression> {
    let ends = OneOf(&[SMALLER, "larger"]);
    let [end, left, right] = captures(&[ends, Is(OF), Longest, Is(" and "), Longest], text)?;
    let end = if end == SMALLER {
        HywayPick::Smaller
    } else {
        HywayPick::Larger
    };
    Some(HywayExpression::Pick {
        end,
        left: boxed(left),
        right: boxed(right),
    })
}

/// Reads `value to 2 places`, or `to 1 place`, and `nearest whole of value`.
pub fn rounded_form(text: &str) -> Option<HywayExpression> {
    let digits = Every(|c| c.is_ascii_digit());
    let pattern = [Longest, Is(" to "), digits, OneOf(&[" place", " places"])];
    if let Some([value, places, _]) = captures(&pattern, text) {
        return Some(HywayExpression::Places {
            value: boxed(value),
            places: places.to_owned(),
        });
    }
    let [whole] = captures(&[Is("nearest whole of "), Longest], text)?;
    Some(HywayExpression::Nearest(boxed(whole)))
}

/// Reads the forms that run to the end of their text: `smaller of a and b`, and a call with
/// several inputs, whose commas are its own. Such a call may end a sum or a product, whose
/// operator then stands before its phrase.
pub fn long_form(text: &str) -> Option<HywayExpression> {
    if let Some(picked) = pick(text) {
        return Some(picked);
    }
    let (phrase, inputs) = sides(text, OF)?;
    if !masked(inputs).contains(", ") {
        return None;
    }
    if LIST_PARTS.contains(&phrase) {
        return Some(call(phrase, &[inputs]));
    }
    let called = || call(phrase, &parts(inputs, ", "));
    Some(sum_or_product(text, phrase.len()).unwrap_or_else(called))
}

/// Reads `a up to b`, then sums, then products.
pub fn number_form(text: &str) -> Option<HywayExpression> {
    if let Some((from, to)) = sides(text, " up to ") {
        return Some(HywayExpression::Range {
            from: boxed(from),
            to: boxed(to),
        });
    }
    sum_or_product(text, text.len())
}

fn is_digits(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| c.is_ascii_digit())
}

/// Whether `text` is a number as written: digits, with a minus and decimals if it has them.
pub fn is_number(text: &str) -> bool {
    let size = text.strip_prefix('-').unwrap_or(text);
    match size.split_once('.') {
        Some((whole, decimals)) => is_digits(whole) && is_digits(decimals),
        None => is_digits(size),
    }
}

/// Reads a number, a negation and an empty list.
pub fn plain_value(text: &str) -> Option<HywayExpression> {
    if is_number(text) {
        return Some(HywayExpression::Number(text.to_owned()));
    }
    let starts_word = |rest: &&str| rest.starts_with(|c: char| !c.is_whitespace());
    if let Some(negated) = text.strip_prefix('-').filter(starts_word) {
        return Some(HywayExpression::Negate(boxed(negated)));
    }
    let [plural] = captures(&[Is("no "), Longest], text)?;
    Some(HywayExpression::None(plural.to_owned()))
}

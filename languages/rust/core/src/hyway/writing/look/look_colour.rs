use crate::hyway::page::HywayLookColour;
use crate::patterns::naming_conventions::hyphenated_case;

const HEX_BASE: u32 = 16;
const SHORT_HEX_DIGITS: usize = 3;
const HEX_DIGITS: usize = 6;

/// The digits of `#4a752c`, `#345`, `white` or `black`, without the `#`.
fn hex_digits(value: &str) -> Option<&str> {
    let hex = match value {
        "white" => "#fff",
        "black" => "#000",
        _ => value,
    };
    let digits = hex.strip_prefix('#')?;
    let is_hex = |c: char| c.is_ascii_digit() || ('a'..='f').contains(&c);
    let is_sized = [SHORT_HEX_DIGITS, HEX_DIGITS].contains(&digits.len());
    (is_sized && digits.chars().all(is_hex)).then_some(digits)
}

/// The parts of a colour out of 255, such as `15, 29, 43`.
fn channels(digits: &str) -> String {
    let values: Vec<u32> = digits
        .chars()
        .filter_map(|c| c.to_digit(HEX_BASE))
        .collect();
    let channels: Vec<String> = if values.len() == SHORT_HEX_DIGITS {
        let doubled = values.iter().map(|value| value * HEX_BASE + value);
        doubled.map(|channel| channel.to_string()).collect()
    } else {
        let pairs = values.chunks(2);
        let joined = pairs.map(|pair| pair.iter().fold(0, |sum, value| sum * HEX_BASE + value));
        joined.map(|channel| channel.to_string()).collect()
    };
    channels.join(", ")
}

/// How much a colour hides, such as `0.45`, `.5` or `0`.
fn is_share(text: &str) -> bool {
    if text == "0" {
        return true;
    }
    let part = text.strip_prefix('0').unwrap_or(text).strip_prefix('.');
    part.is_some_and(|part| !part.is_empty() && part.chars().all(|c| c.is_ascii_digit()))
}

/// The CSS of a colour: `#4a752c`, `white`, `black` or a name of a look's `colours`, which may go
/// on with how much of what lies under it it hides (`black at 0.45`); `None` for any other text.
pub fn look_colour(colours: &[HywayLookColour], text: &str) -> Option<String> {
    let shared = text.rsplit_once(" at ");
    let shared = shared.filter(|(seen, share)| !seen.is_empty() && is_share(share));
    let seen = shared.map_or(text, |(seen, _)| seen);
    let named = colours.iter().find(|colour| colour.name == seen);
    if let (Some(named), None) = (named, shared) {
        return Some(format!("var(--{})", hyphenated_case(&named.name)));
    }
    let digits = hex_digits(named.map_or(seen, |named| &named.value))?;
    Some(match shared {
        Some((_, share)) => format!("rgba({}, {share})", channels(digits)),
        None => format!("#{digits}"),
    })
}

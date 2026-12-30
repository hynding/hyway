use super::page_refusal;
use crate::hyway::page::{HywayPageClock, HywayPagePace};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::parsed_expression;
use crate::hyway::HywayError;
use Part::{Is, Longest, Shortest};

/// Reads `<count> each second`, which keeps a steady pace: the count and what it runs under.
fn steady(text: &str) -> Option<(&str, Option<&str>)> {
    if let Some([count, condition]) =
        captures(&[Shortest, Is(" each second while "), Longest], text)
    {
        return Some((count, Some(condition)));
    }
    captures(&[Shortest, Is(" each second")], text).map(|[count]| (count, None))
}

/// Reads `every <ms>`, which waits after each tick: the milliseconds and what it runs under.
fn waiting(text: &str) -> Option<(&str, Option<&str>)> {
    let every = Is("every ");
    if let Some([ms, condition]) = captures(&[every, Shortest, Is(" while "), Longest], text) {
        return Some((ms, Some(condition)));
    }
    captures(&[every, Longest], text).map(|[ms]| (ms, None))
}

/// Reads what a page's `ticks` says: `every <ms>` or `<count> each second`, either with a trailing
/// `while <condition>`. `None` for "". Refuses anything else.
pub fn parsed_page_clock(text: &str) -> Result<Option<HywayPageClock>, HywayError> {
    if text.is_empty() {
        return Ok(None);
    }
    let steady = steady(text).map(|said| (HywayPagePace::Steady, said));
    let (pace, (amount, condition)) = steady
        .or_else(|| waiting(text).map(|said| (HywayPagePace::Waiting, said)))
        .ok_or_else(|| page_refusal(&format!("ticks: {text}")))?;
    Ok(Some(HywayPageClock {
        pace,
        amount: parsed_expression(amount),
        condition: condition.map(parsed_expression),
    }))
}

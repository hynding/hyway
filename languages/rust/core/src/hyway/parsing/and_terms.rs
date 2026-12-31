use super::{masked, word_start};

const AND: &str = " and ";
const PICKS: [&str; 2] = ["smaller of ", "larger of "];

/// Where the first pick in `text` ends, when it starts before `limit`.
fn pick_end(text: &str, limit: usize) -> Option<usize> {
    PICKS
        .iter()
        .filter_map(|pick| word_start(text, pick).map(|start| (start, start + pick.len())))
        .filter(|(start, _)| *start < limit)
        .min()
        .map(|(_, end)| end)
}

/// The parts of `text` between its `and`s. The `and` of `smaller of a and b` joins two numbers,
/// not two conditions, so it parts nothing, and neither does one in parentheses.
pub fn and_terms(text: &str) -> Vec<String> {
    let read = masked(text);
    let mut terms = Vec::new();
    let mut start = 0;
    let mut place = 0;
    let mut open_picks = 0;
    while let Some(and) = read[place..].find(AND) {
        if let Some(end) = pick_end(&read[place..], and) {
            open_picks += 1;
            place += end;
            continue;
        }
        let end = place + and;
        place = end + AND.len();
        if open_picks > 0 {
            open_picks -= 1;
        } else {
            terms.push(text[start..end].to_owned());
            start = place;
        }
    }
    terms.push(text[start..].to_owned());
    terms
}

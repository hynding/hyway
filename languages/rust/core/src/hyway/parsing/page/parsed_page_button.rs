use super::parsed_action;
use crate::hyway::page::{HywayPageButton, HywayPageInstead, HywayPagePlayed};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::parsed_expression;
use Part::{Every, Is, Longest, LongestWithout, Shortest};

/// Has `button` say what the last ending of `text` says, and gives the text before it; `None` when
/// there is no ending.
fn rest_before_ending<'t>(button: &mut HywayPageButton, text: &'t str) -> Option<&'t str> {
    let answered = [Longest, Is(", answered by "), LongestWithout(",")];
    if let Some([rest, answer]) = captures(&answered, text) {
        button.answer = Some(answer.to_owned());
        return Some(rest);
    }
    let kept = [Longest, Is(", kept as _"), LongestWithout("_"), Is("_")];
    if let Some([rest, name]) = captures(&kept, text) {
        button.kept = Some(name.to_owned());
        return Some(rest);
    }
    let digits = Every(|c| c.is_ascii_digit());
    let by = Is(", played by ");
    let played = [
        Longest,
        by,
        LongestWithout(","),
        Is(" every "),
        digits,
        Is(" ms"),
    ];
    if let Some([rest, phrase, ms]) = captures(&played, text) {
        button.played = Some(HywayPagePlayed {
            phrase: phrase.to_owned(),
            ms: ms.to_owned(),
        });
        return Some(rest);
    }
    // Last, since its condition would take the other endings for a part of itself.
    let shown = [Shortest, Is(", shown as "), Shortest, Is(" when "), Longest];
    let [rest, picture, condition] = captures(&shown, text)?;
    button.instead = Some(HywayPageInstead {
        picture: picture.to_owned(),
        condition: parsed_expression(condition),
    });
    Some(rest)
}

/// Reads what a button does: an action, which may go on with `answered by <item>`, `kept as
/// _name_`, `played by <action> every <number> ms` and `shown as <picture> when <condition>`, in
/// any order.
pub fn parsed_page_button(name: &str, value: &str) -> HywayPageButton {
    let mut button = HywayPageButton {
        name: name.to_owned(),
        action: parsed_action(""),
        answer: None,
        kept: None,
        played: None,
        instead: None,
    };
    let mut text = value;
    while let Some(rest) = rest_before_ending(&mut button, text) {
        text = rest;
    }
    button.action = parsed_action(text);
    button
}

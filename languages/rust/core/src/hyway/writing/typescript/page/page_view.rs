use crate::hyway::page::HywayPage;
use crate::hyway::writing::engine::EnginePlan;
use crate::hyway::writing::item_kinds::{is_creation, OPTIONS, STATE, TRANSITION};
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{HywayField, HywayFile, HywayItem};

/// The state a page has beside its game's.
#[derive(Debug)]
pub struct PageView<'g> {
    pub fields: &'g [HywayField],
    /// The creation that gives them when a game starts.
    pub start: &'g HywayItem,
    /// The options the player may choose that the game knows nothing of.
    pub options: &'g [HywayField],
    /// The transition that takes in each event once it has played out.
    pub step: &'g HywayItem,
    /// The type of those events.
    pub event_type: &'g str,
}

/// What a page with a state of its own cannot have yet; `None` where it has none of it.
fn unfit(page: &HywayPage) -> Option<String> {
    if page.clock.is_some() {
        return Some("ticks".to_owned());
    }
    let mut buttons = page.buttons.iter().chain(&page.controls);
    let asking = buttons.find(|button| {
        button.answer.is_some() || button.kept.is_some() || button.played.is_some()
    })?;
    Some(format!("a button \"{}\" that asks something", asking.name))
}

/// The page's transition that takes in what has played out.
fn step<'g>(page: &HywayPage, items: &'g [HywayItem]) -> Written<&'g HywayItem> {
    let step = &page.step;
    if step.is_empty() {
        return Err(refusal(
            "hyway cannot play out a page that has no \"steps\" to say what takes in",
        ));
    }
    let mut items = items.iter();
    let item = items
        .find(|item| item.phrase == *step && item.kind == TRANSITION && item.inputs.is_empty());
    found(item, || {
        format!("a transition \"{step}\" of the page that takes nothing")
    })
}

/// The state a page has of its own (`## view ($)`); `None` for one that has none. Fails when what
/// starts it (`## new view (+)`) or its `steps` is missing, when the engine reports no events to
/// play out, and for a clock or a question beside it.
pub fn page_view<'g>(
    page: &HywayPage,
    file: &'g HywayFile,
    engine: &EnginePlan<'g>,
) -> Written<Option<PageView<'g>>> {
    let of_kind = |kind: &str| file.items.iter().find(|item| item.kind == kind);
    let Some(state) = of_kind(STATE) else {
        if page.step.is_empty() {
            return Ok(None);
        }
        let step = &page.step;
        return Err(refusal(format!(
            "hyway cannot do \"{step}\" on a page with no state of its own"
        )));
    };
    if let Some(unfit) = unfit(page) {
        return Err(refusal(format!(
            "hyway cannot have {unfit} on a page with a state of its own yet"
        )));
    }
    let start = file.items.iter().find(|item| is_creation(item));
    let start = found(start, || {
        format!("what starts the \"{}\" of the page", state.phrase)
    })?;
    let step = step(page, &file.items)?;
    let events = found(engine.reported, || {
        "the events that the page plays out".to_owned()
    })?;
    Ok(Some(PageView {
        fields: &state.fields,
        start,
        options: of_kind(OPTIONS).map_or(&[], |item| &item.fields),
        step,
        event_type: &events.phrase,
    }))
}

use crate::hyway::page::HywayPage;
use crate::hyway::writing::engine::EnginePlan;
use crate::hyway::writing::expressions::{held_expressions, held_parts, read_names};
use crate::hyway::writing::typescript::page::page_plan::asked;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression, HywayFile};

/// The name a page reads what the last action reported by.
const EVENTS: &str = "events";

/// One answer a page keeps, by the name it keeps it under.
#[derive(Debug, Clone)]
pub struct KeptAnswer {
    pub name: String,
    pub type_name: String,
}

/// What a page keeps beside its game until the player does something else.
#[derive(Debug)]
pub struct PageKept {
    /// The phrase of the game's events, which the last action reported; "" when the page does not
    /// read them.
    pub event_type: String,
    /// The answers it keeps.
    pub answers: Vec<KeptAnswer>,
}

/// Every value the page file works out from what the page keeps and what the engine shows.
fn worked_out<'f>(page: &'f HywayPage, file: &'f HywayFile) -> Vec<&'f HywayExpression> {
    let own = file.items.iter().flat_map(|item| &item.sentences);
    let mut worked = held_expressions(file.board.iter().chain(own));
    worked.extend(page.shows.iter().map(|shown| &shown.source));
    worked.extend(&page.message);
    let keys = page.keys.iter().map(|key| &key.does.guard);
    let overlay = page.overlay.iter().map(|overlay| &overlay.guard);
    let guide = page.guide.iter().map(|guide| &guide.guard);
    let guards = keys.chain(overlay).chain(guide).flatten();
    worked.extend(guards.map(|guard| &guard.condition));
    for row in page.overlay.iter().flat_map(|overlay| &overlay.rows) {
        worked.extend(held_parts(&row.text));
        worked.extend(row.detail.iter().flat_map(|detail| held_parts(detail)));
    }
    worked
}

/// What a page keeps beside its game; `None` for one that keeps nothing. Fails for an answer to
/// something the engine does not work out.
pub fn page_kept(
    page: &HywayPage,
    file: &HywayFile,
    engine: &EnginePlan,
) -> Written<Option<PageKept>> {
    let mut read = worked_out(page, file).into_iter().flat_map(read_names);
    let reported = engine.reported.filter(|_| read.any(|name| name == EVENTS));
    let event_type = reported.map_or_else(String::new, |events| events.phrase.clone());
    let mut answers = Vec::new();
    for button in page.buttons.iter().chain(&page.controls) {
        if let Some(name) = &button.kept {
            answers.push(KeptAnswer {
                name: name.clone(),
                type_name: type_names::optional(&asked(engine, &button.action.phrase)?.type_name),
            });
        }
    }
    let is_keeping = !event_type.is_empty() || !answers.is_empty();
    Ok(is_keeping.then_some(PageKept {
        event_type,
        answers,
    }))
}

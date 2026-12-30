use super::page_refusal;
use crate::hyway::page::{HywayPageCard, HywayPageGuide};
use crate::hyway::parsing::parsed_rows;
use crate::hyway::{HywayError, HywayGuard};

const COLUMNS: [&str; 3] = ["picture", "key", "text"];

/// Reads the table of a page's guide, a card for each row: a `picture`, the `key` that does
/// something about it and the `text` that says what. `None` for no table. Refuses one with other
/// columns.
pub fn parsed_guide(
    lines: &[&str],
    guard: Option<HywayGuard>,
) -> Result<Option<HywayPageGuide>, HywayError> {
    let rows = parsed_rows(lines);
    let Some((header, rows)) = rows.split_first() else {
        return Ok(None);
    };
    if header != &COLUMNS {
        return Err(page_refusal(lines[0]));
    }
    let cell = |row: &[String], place: usize| row.get(place).cloned().unwrap_or_default();
    Ok(Some(HywayPageGuide {
        guard,
        cards: rows
            .iter()
            .map(|row| HywayPageCard {
                picture: cell(row, 0),
                key: cell(row, 1),
                text: cell(row, 2),
            })
            .collect(),
    }))
}

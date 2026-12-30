use super::{page_refusal, parsed_action};
use crate::hyway::page::{HywayPageOverlay, HywayPageRow, HywayPageRowButton};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::{parsed_rows, text_parts};
use crate::hyway::{HywayError, HywayGuard};

const TEXT: &str = "text";
/// What the columns after the first may be called; every table has the text.
const COLUMNS: [&str; 4] = ["picture", TEXT, "detail", "button"];

/// `Label: what it does`, or none for an empty cell.
fn button(cell: &str) -> Result<Option<HywayPageRowButton>, HywayError> {
    if cell.is_empty() {
        return Ok(None);
    }
    let pattern = [Part::LongestWithout(":"), Part::Is(": "), Part::Longest];
    let [name, action] = captures(&pattern, cell).ok_or_else(|| page_refusal(cell))?;
    Ok(Some(HywayPageRowButton {
        name: name.to_owned(),
        action: parsed_action(action.trim_start()),
    }))
}

fn overlay_row(cells: &[String], header: &[String]) -> Result<HywayPageRow, HywayError> {
    let cell = |column: &str| {
        let place = header.iter().skip(1).position(|name| name == column);
        let cell = place.and_then(|place| cells.get(place + 1));
        cell.map_or("", String::as_str)
    };
    let detail = cell("detail");
    Ok(HywayPageRow {
        word: cells[0].clone(),
        picture: cell("picture").to_owned(),
        text: text_parts(cell(TEXT)),
        detail: (!detail.is_empty()).then(|| text_parts(detail)),
        button: button(cell("button"))?,
    })
}

/// Reads the table of what covers a page's board: a word of a choice, whose name heads the first
/// column, then the `text` it is covered with and, in a table with columns called so, the
/// `picture` over it and the `detail` and the `button` under it. `guard` is what the overlay waits
/// for beside. `None` for no table. Refuses one with other columns.
pub fn parsed_overlay(
    lines: &[&str],
    guard: Option<HywayGuard>,
) -> Result<Option<HywayPageOverlay>, HywayError> {
    let rows = parsed_rows(lines);
    let Some((header, rows)) = rows.split_first() else {
        return Ok(None);
    };
    let columns = &header[1..];
    let is_known = |column: &String| COLUMNS.contains(&column.as_str());
    if !columns.iter().any(|column| column == TEXT) || !columns.iter().all(is_known) {
        return Err(page_refusal(lines[0]));
    }
    let rows: Result<_, _> = rows.iter().map(|row| overlay_row(row, header)).collect();
    Ok(Some(HywayPageOverlay {
        field: header[0].clone(),
        guard,
        rows: rows?,
    }))
}

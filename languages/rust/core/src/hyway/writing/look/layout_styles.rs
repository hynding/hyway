use crate::hyway::page::HywayPage;
use crate::hyway::writing::{refusal, Written};

const NUMBERS_UNDER_TITLE: &str =
    "/* What stands before the break shares the first row, the numbers the second. */
header { flex-wrap: wrap; row-gap: 6px; }
header::after { content: \"\"; order: 1; flex-basis: 100%; }
.score { order: 2; flex: 1; text-align: center; }";

const SETTINGS_BESIDE_BOARD: &str = "/* Side by side while there is room, and one under the other when there is not. */
.game { display: grid; grid-template-columns: minmax(0, 1fr) minmax(14rem, 18rem); grid-template-areas: \"header settings\" \"engine settings\" \"stage settings\" \"help settings\" \". settings\"; grid-template-rows: auto auto auto auto 1fr; align-items: start; gap: 8px 16px; padding: 12px; }
@media (max-width: 40rem) {
.game { grid-template-columns: minmax(0, 1fr); grid-template-areas: \"header\" \"engine\" \"stage\" \"help\" \"settings\"; grid-template-rows: none; }
}
header { grid-area: header; }
.engine { grid-area: engine; margin: 0; }
.help { grid-area: help; margin: 0; text-align: center; }
.stage { grid-area: stage; user-select: none; }
/* As wide as fits both the column and the window's height; the board's shape sets its height. */
.board, canvas.board { display: block; width: min(100%, calc((100vh - 9rem) * var(--board-shape, 1))); margin: 0 auto; }
.settings { grid-area: settings; display: grid; justify-content: stretch; gap: 12px; margin: 0; padding: 12px; }
.settings fieldset { display: grid; gap: 6px; margin: 0; padding: 8px 10px 10px; border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 6px; }
.settings legend { padding: 0 5px; }
.settings label { justify-content: space-between; }
.settings .check { justify-content: flex-start; }
.settings input[type=\"number\"] { width: 4.5rem; padding: 3px 5px; }";

const OVER_BOARD: &str = "/* The browser tab and screen readers have the title; the board needs the room. */
h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
header { display: contents; }
.score, .engine, header button { grid-row: 1; z-index: 2; margin: 1.2vmin 0; }
.score, .engine { font-size: max(12px, 2.2vmin); text-transform: uppercase; text-shadow: 0 1px 2px #000; }
.score b { margin-left: 0.3em; font-size: 1.4em; }
.engine { text-align: right; pointer-events: none; }
.engine a { font-size: 0.75em; opacity: 0.8; pointer-events: auto; }
header button { padding: 0.5vmin; }
header button img { width: max(16px, 3vmin); height: max(16px, 3vmin); }
.stage { grid-area: 1 / 1 / 3 / -1; align-self: start; margin: 0 -1.6vmin; overflow: hidden; touch-action: none; user-select: none; }
.overlay { z-index: 1; gap: 1vmin; padding: 0; }
.overlay img { width: 8vmin; height: 8vmin; }
.overlay p { font-size: max(18px, 4vmin); }
.overlay small { font-size: max(12px, 2.2vmin); opacity: 0.85; }
.guide { gap: 2vmin; margin: 1vmin 0; }
.guide li { gap: 0.8vmin; width: 15vmin; padding: 1.2vmin; font-size: max(11px, 1.8vmin); }
.guide-picture { height: 11vmin; }
.guide kbd { font-size: max(14px, 2.6vmin); }";

/// A column for each number, one for the links that takes what is left, and one for each button.
fn over_board_styles(page: &HywayPage) -> String {
    let mut columns = vec!["auto"; page.shows.len()];
    columns.push("1fr");
    columns.resize(columns.len() + page.buttons.len(), "auto");
    let columns = columns.join(" ");
    let mut lines = vec![
        "/* The board is as wide as the window, and everything else lies over it, as large as the window lets it. */"
            .to_owned(),
        format!(".game {{ position: relative; display: grid; grid-template-columns: {columns}; grid-template-rows: auto 1fr; align-items: center; column-gap: 1.2vmin; padding: 0 1.6vmin; }}"),
        OVER_BOARD.to_owned(),
        "/* Nothing is put in a cell the board covers but by name. */".to_owned(),
    ];
    let links_column = page.shows.len() + 1;
    lines.extend(
        (1..links_column)
            .map(|column| format!(".score:nth-of-type({column}) {{ grid-column: {column}; }}")),
    );
    lines.push(format!(".engine {{ grid-column: {links_column}; }}"));
    lines.extend((1..=page.buttons.len()).map(|button| {
        let column = links_column + button;
        format!("header button:nth-of-type({button}) {{ grid-column: {column}; }}")
    }));
    lines.join("\n")
}

/// How the parts of a page lie, by what its look's `layout` says, on top of `base_styles`; "" for a
/// look that says nothing, whose parts lie one under the other. Fails for a layout that is none.
pub fn layout_styles(page: &HywayPage, layout: &str) -> Written {
    match layout {
        "" => Ok(String::new()),
        "numbers under the title" => Ok(NUMBERS_UNDER_TITLE.to_owned()),
        "settings beside the board" => Ok(SETTINGS_BESIDE_BOARD.to_owned()),
        "over the board" => Ok(over_board_styles(page)),
        _ => Err(refusal(format!(
            "hyway cannot lay a page out with \"{layout}\""
        ))),
    }
}

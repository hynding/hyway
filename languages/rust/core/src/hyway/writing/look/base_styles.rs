use crate::hyway::writing::typescript::page::PagePlan;

const PAGE: &str = "* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; font-family: Helvetica, Arial, sans-serif; }
.game { margin: 0 auto; padding: 16px; }
header { display: flex; align-items: center; gap: 12px; }
h1 { flex: 1; margin: 0; }
.score b { margin-left: 4px; }
button { font: inherit; border: 0; border-radius: 6px; cursor: pointer; }
.engine { margin: 8px 0; font-size: 13px; }
.engine a { color: inherit; }
.stage { position: relative; }
/* The board places its own pictures, whatever its size. */
.board { border-radius: inherit; overflow: hidden; }
canvas.board { display: block; width: 100%; height: auto; }";
const BUTTONS: &str = "header button { padding: 6px; }
header button img { display: block; width: 22px; height: 22px; }";
const ANSWER: &str = ".answer { float: right; font-weight: 700; }";
const MESSAGE: &str = ".message { min-height: 1.4em; margin: 12px 0; text-align: center; }";
const CONTROLS: &str = ".controls { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
.controls button { padding: 8px 14px; }";
const SETTINGS: &str = ".settings { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; font-size: 14px; }
.settings label { display: flex; align-items: center; gap: 6px; }
.settings label[hidden] { display: none; }
.settings input[type=\"number\"] { width: 3.5em; font: inherit; }
.settings input:disabled { opacity: 0.4; }
.settings button { padding: 8px 14px; }
.settings .problem { flex-basis: 100%; margin: 0; color: #ff9a9e; text-align: center; }
.settings .problem:empty { display: none; }";
const HELP: &str = ".help { font-size: 13px; opacity: 0.8; }";
const PRESSED: &str = ".board input:hover { filter: brightness(1.3); }";
const OVERLAY: &str = ".overlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 16px; border-radius: inherit; text-align: center; }
.overlay[hidden] { display: none; }
.overlay img { width: 64px; height: 64px; }
.overlay p { margin: 0; font-size: 24px; font-weight: 700; }
.overlay button { padding: 10px 18px; font-size: 16px; }";
const POINTING: &str = "/* The player points at the board through what covers it. */
.overlay { pointer-events: none; }
.overlay button { pointer-events: auto; }";
const GUIDE: &str = ".guide { display: flex; align-items: stretch; gap: 16px; margin: 8px 0; padding: 0; list-style: none; }
.guide[hidden] { display: none; }
.guide li { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 120px; padding: 10px; border-radius: 8px; font-size: 14px; }
.guide-picture { height: 90px; }
.guide kbd { min-width: 2.2em; padding: 0.1em 0.4em; border: 1px solid rgba(255, 255, 255, 0.6); border-radius: 6px; background: rgba(255, 255, 255, 0.12); font: 700 20px Helvetica, Arial, sans-serif; }";

/// What every page looks like before its `## Look` says more, by the parts this one has. They lie
/// one under the other, the board as wide as the page lets it be and the overlay over it.
pub fn base_styles(plan: &PagePlan) -> Vec<String> {
    let page = plan.page;
    let is_answering = page.buttons.iter().any(|button| button.answer.is_some());
    let is_answering_below = plan.is_answering_below();
    let parts = [
        (PAGE, true),
        (BUTTONS, !page.buttons.is_empty()),
        (ANSWER, is_answering && !is_answering_below),
        (MESSAGE, is_answering_below),
        (CONTROLS, !page.controls.is_empty()),
        (SETTINGS, !page.settings.is_empty()),
        (HELP, !page.help.is_empty()),
        (
            PRESSED,
            plan.has_picture(|drawing| drawing.pressed.is_some()),
        ),
        (OVERLAY, page.overlay.is_some()),
        (POINTING, page.pointing.is_some() && page.overlay.is_some()),
        (GUIDE, page.guide.is_some()),
    ];
    let had = parts.into_iter().filter(|(_, is_had)| *is_had);
    had.map(|(styles, _)| styles.to_owned()).collect()
}

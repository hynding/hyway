use super::guide_html::guide_html;
use super::settings_html::{capitalized, settings_html};
use super::{control_id, escaped_html, PageBoard, PagePlan};
use crate::hyway::writing::typescript::board::picture_url;
use crate::hyway::writing::Written;

/// The values beside the board, each under its label, then the buttons with pictures.
fn header_lines(plan: &PagePlan) -> Vec<String> {
    let mut lines = vec![format!("<h1>{}</h1>", escaped_html(&plan.page.title))];
    lines.extend(plan.page.shows.iter().map(|shown| {
        let (label, id) = (escaped_html(&shown.label), control_id(&shown.label));
        format!("<div class=\"score\">{label} <b id=\"{id}\">0</b></div>")
    }));
    lines.extend(plan.page.buttons.iter().map(|button| {
        let id = control_id(&button.name);
        let label = escaped_html(&capitalized(&button.name));
        let url = picture_url(&format!("icon {}", button.name));
        let icon = format!("<img id=\"{id}-icon\" src=\"{url}\" alt=\"\" />");
        format!("<button id=\"{id}\" aria-label=\"{label}\">{icon}</button>")
    }));
    lines
}

/// What may cover the board, with the parts any row of its table has.
fn overlay_lines(plan: &PagePlan) -> Written<Vec<String>> {
    let Some(overlay) = &plan.page.overlay else {
        return Ok(Vec::new());
    };
    let rows = &overlay.rows;
    let mut lines = vec!["<div id=\"overlay\" class=\"overlay\" hidden>".to_owned()];
    if rows.iter().any(|row| !row.picture.is_empty()) {
        lines.push("<img id=\"overlay-icon\" alt=\"\" />".to_owned());
    }
    lines.push("<p id=\"overlay-text\"></p>".to_owned());
    lines.extend(guide_html(plan)?);
    if rows.iter().any(|row| row.detail.is_some()) {
        lines.push("<small id=\"overlay-detail\"></small>".to_owned());
    }
    if rows.iter().any(|row| row.button.is_some()) {
        lines.push("<button id=\"overlay-button\"></button>".to_owned());
    }
    lines.push("</div>".to_owned());
    Ok(lines)
}

/// Where the answers to what the buttons ask are shown; none for a page that asks nothing.
fn answer_line(plan: &PagePlan) -> Option<String> {
    let mut buttons = plan.page.buttons.iter();
    let is_answering = buttons.any(|button| button.answer.is_some());
    (is_answering && !plan.is_answering_below())
        .then(|| "<span id=\"answer\" class=\"answer\" aria-live=\"polite\"></span>".to_owned())
}

/// What stands under the board: the line that says how the game stands, buttons and settings.
fn lower_lines(plan: &PagePlan) -> Written<Vec<String>> {
    let mut lines = Vec::new();
    if plan.is_answering_below() {
        lines.push("<p id=\"answer\" class=\"message\" role=\"status\"></p>".to_owned());
    }
    let controls = &plan.page.controls;
    if !controls.is_empty() {
        lines.push("<nav class=\"controls\" aria-label=\"Controls\">".to_owned());
        lines.extend(controls.iter().map(|control| {
            let (id, name) = (control_id(&control.name), escaped_html(&control.name));
            format!("<button id=\"{id}\" type=\"button\">{name}</button>")
        }));
        lines.push("</nav>".to_owned());
    }
    lines.extend(settings_html(plan)?);
    if !plan.page.help.is_empty() {
        let help = escaped_html(&plan.page.help);
        lines.push(format!("<p class=\"help\">{help}</p>"));
    }
    Ok(lines)
}

/// The page from its start to what its header holds.
fn opening(plan: &PagePlan, title: &str) -> String {
    let name = escaped_html(&plan.page.title);
    format!(
        "<!doctype html>
<html lang=\"en\">
<head>
<meta charset=\"utf-8\" />
<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
<title>{name} · {title}</title>
<link rel=\"stylesheet\" href=\"../styles.css\" />
</head>
<body>
<main class=\"game\">
<header>"
    )
}

/// The end of the page, which starts the game of the language its address asks for.
fn ending(folder: &str) -> String {
    format!(
        "</main>
<script type=\"module\">
const engine = new URLSearchParams(location.search).get(\"engine\") === \"rust\" ? \"rust\" : \"typescript\";
import(`../dist/{folder}/${{engine}}.js`);
</script>
</body>
</html>
"
    )
}

/// A game's page as HTML: its title and values, its buttons and their answers, the board, what may
/// cover it, and under it how the game stands, more buttons, the settings and the line of help.
pub fn page_html(plan: &PagePlan, board: &PageBoard) -> Written {
    let tag = board.tag;
    let mut lines = vec![opening(plan, board.title)];
    lines.extend(header_lines(plan));
    lines.push(
        "</header>
<p class=\"engine\">
<a href=\"?engine=typescript\">TypeScript</a> · <a href=\"?engine=rust\">Rust (WebAssembly)</a>"
            .to_owned(),
    );
    lines.extend(answer_line(plan));
    lines.push(format!(
        "</p>
<div id=\"stage\" class=\"stage\">
<{tag} id=\"board\" class=\"board\"></{tag}>"
    ));
    lines.extend(overlay_lines(plan)?);
    lines.push("</div>".to_owned());
    lines.extend(lower_lines(plan)?);
    lines.push(ending(board.folder));
    Ok(lines.join("\n"))
}

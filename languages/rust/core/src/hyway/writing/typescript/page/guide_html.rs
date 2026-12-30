use super::{escaped_html, PagePlan};
use crate::hyway::page::HywayPageCard;
use crate::hyway::writing::typescript::board::{picture_url, sized_picture};
use crate::hyway::writing::{found, Written};

/// A very tall picture shows only its bottom, at most this many times its width.
const TALLEST: f64 = 3.0;
const PERCENT: f64 = 100.0;
/// How many decimals of a percentage are written; the browser rounds to the pixel.
const PLACES: f64 = 100.0;

fn percent(share: f64) -> String {
    format!("{}%", (share * PERCENT * PLACES).round() / PLACES)
}

/// The number a page file writes for a side of a picture.
fn side(digits: &str) -> Written<f64> {
    found(digits.parse().ok(), || format!("the number \"{digits}\""))
}

/// The first frame of a card's picture, as the styles of the element that shows it.
fn picture_style(plan: &PagePlan, name: &str) -> Written {
    let picture = sized_picture(&plan.shown_game, name)?;
    let (wide, high) = (side(&picture.width)?, side(&picture.height)?);
    let shown = high.min(wide * TALLEST);
    let frames = percent(f64::from(u32::try_from(picture.frames).unwrap_or(u32::MAX)));
    let (width, url) = (&picture.width, picture_url(name));
    Ok(format!(
        "aspect-ratio: {width} / {shown}; background: url({url}) 0 100% / {frames} {} no-repeat",
        percent(high / shown)
    ))
}

fn card_lines(plan: &PagePlan, card: &HywayPageCard) -> Written<[String; 5]> {
    let style = picture_style(plan, &card.picture)?;
    Ok([
        "<li>".to_owned(),
        format!("<div class=\"guide-picture\" style=\"{style}\"></div>"),
        format!("<kbd>{}</kbd>", escaped_html(&card.key)),
        format!("<span>{}</span>", escaped_html(&card.text)),
        "</li>".to_owned(),
    ])
}

/// The cards of a page's guide, in the overlay; none for a page without one. Fails for a card with
/// a picture that `## Pictures` does not have, since its size is not known.
pub fn guide_html(plan: &PagePlan) -> Written<Vec<String>> {
    let Some(guide) = &plan.page.guide else {
        return Ok(Vec::new());
    };
    let mut lines = vec!["<ul id=\"overlay-guide\" class=\"guide\" hidden>".to_owned()];
    for card in &guide.cards {
        lines.extend(card_lines(plan, card)?);
    }
    lines.push("</ul>".to_owned());
    Ok(lines)
}

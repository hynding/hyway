use super::{is_amount, PicturePaints};

/// How a shape is painted with a colour or a run of them: `filled white`, `lined #386641`.
fn painted(phrase: &str, paints: &mut PicturePaints) -> Option<String> {
    let ways = [("filled ", "fill"), ("lined ", "stroke")];
    let (attribute, text) = ways
        .iter()
        .find_map(|(way, attribute)| Some((attribute, phrase.strip_prefix(way)?)))?;
    Some(format!("{attribute}=\"{}\"", paints.paint(text)?))
}

fn faded(phrase: &str) -> Option<String> {
    let share = phrase.strip_prefix("faded to ")?;
    is_amount(share).then(|| format!("opacity=\"{share}\""))
}

/// Round ends would close the gaps between the dashes, so they end square.
fn dashed(phrase: &str) -> Option<String> {
    let (dash, gap) = phrase.strip_prefix("dashed ")?.split_once(" by ")?;
    let is_dashed = is_amount(dash) && is_amount(gap);
    is_dashed.then(|| format!("stroke-dasharray=\"{dash} {gap}\" stroke-linecap=\"butt\""))
}

/// The attributes that say how a shape is painted; `None` for a phrase that says nothing of that.
pub fn paint_attributes(phrase: &str, paints: &mut PicturePaints) -> Option<String> {
    match phrase {
        "bold" => Some("font-weight=\"700\"".to_owned()),
        "pierced" => Some("fill-rule=\"evenodd\"".to_owned()),
        _ => painted(phrase, paints)
            .or_else(|| faded(phrase))
            .or_else(|| dashed(phrase)),
    }
}

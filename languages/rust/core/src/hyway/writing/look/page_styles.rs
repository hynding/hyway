use super::{base_styles, layout_styles, look_colour, look_declarations, look_selector};
use crate::hyway::page::{HywayLook, HywayLookPart};
use crate::hyway::writing::typescript::page::PagePlan;
use crate::hyway::writing::{refusal, Written};
use crate::patterns::naming_conventions::hyphenated_case;

const PAGE: &str = "page";
/// What `page` says of the column its parts lie in, not of what is behind them.
const COLUMN: &str = ".game";

fn is_of_column(phrase: &str) -> bool {
    phrase.ends_with("wide") || phrase.ends_with("inside")
}

/// The rule that gives the look's colours their names; `None` for a look that names none.
fn colour_rule(look: &HywayLook) -> Written<Option<String>> {
    let named = look.colours.iter().map(|colour| {
        let (name, value) = (&colour.name, &colour.value);
        let written = look_colour(&[], value)
            .ok_or_else(|| refusal(format!("hyway cannot read the colour \"{name}: {value}\"")))?;
        Ok(format!("--{}: {written};", hyphenated_case(name)))
    });
    let named: Vec<String> = named.collect::<Written<_>>()?;
    Ok((!named.is_empty()).then(|| format!(":root {{ {} }}", named.join(" "))))
}

/// What `phrases` say of what `selector` finds; `None` when there are none.
fn rule(look: &HywayLook, selector: &str, phrases: &[&str]) -> Written<Option<String>> {
    let declarations = phrases
        .iter()
        .map(|phrase| look_declarations(&look.colours, phrase));
    let declarations: Vec<String> = declarations.collect::<Written<_>>()?;
    Ok((!declarations.is_empty()).then(|| format!("{selector} {{ {} }}", declarations.join(" "))))
}

fn part_rules(look: &HywayLook, part: &HywayLookPart) -> Written<[Option<String>; 2]> {
    let selector = look_selector(&part.name, &part.state)?;
    let says = part.says.iter().map(String::as_str);
    let (column, own): (Vec<_>, Vec<_>) =
        says.partition(|phrase| part.name == PAGE && is_of_column(phrase));
    Ok([rule(look, &selector, &own)?, rule(look, COLUMN, &column)?])
}

/// The styles of a game's page: what every page with such parts looks like, how its `layout` puts
/// them, and what its look says of each. Fails for a layout, part, state, phrase or colour that is
/// none.
pub fn page_styles(plan: &PagePlan, look: &HywayLook) -> Written {
    let layout = layout_styles(plan.page, &look.layout)?;
    let mut rules: Vec<String> = colour_rule(look)?.into_iter().collect();
    rules.extend(base_styles(plan));
    if !layout.is_empty() {
        rules.push(layout);
    }
    for part in &look.parts {
        rules.extend(part_rules(look, part)?.into_iter().flatten());
    }
    rules.push(String::new());
    Ok(rules.join("\n"))
}

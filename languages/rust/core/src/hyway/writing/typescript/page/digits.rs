use crate::hyway::writing::item_kinds::is_constant;
use crate::hyway::writing::Game;
use crate::hyway::HywayExpression;

/// The digits of a number written out, or of one of the game's constants, for what a page has to
/// know before it runs. `None` for anything else.
pub fn digits<'a>(game: &'a Game, value: &'a HywayExpression) -> Option<&'a str> {
    match value {
        HywayExpression::Number(text) => Some(text),
        HywayExpression::Name(name) => {
            let item = game.items.get(name).filter(|item| is_constant(item))?;
            item.value.as_deref()
        }
        _ => None,
    }
}

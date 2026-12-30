use super::{game_uses, kept_type};
use crate::hyway::type_names;
use crate::hyway::writing::rust::{snake_name, ExpressionWriter, SELF};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, world_name, GameSteps};
use crate::hyway::writing::{Game, Written};

/// A game's Rust world: the scenario state its steps share. It holds the options, the game, the
/// events the last transition provided and each name the steps keep with `let`.
pub fn world_code(game: &Game) -> Written {
    let steps = GameSteps::new(game)?;
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, SELF, SELF);
    let type_name = |phrase: &str| expressions.type_name(phrase);
    let title = &game.file.title;
    let mut body = vec![
        format!("/// Scenario state for the {title} steps: what one step leaves for the next."),
        "#[derive(Debug, Default, World)]".to_owned(),
        format!("pub struct {} {{", world_name(game)),
        format!("pub options: {},", type_name(&game.options.phrase)),
        format!("pub state: Option<{}>,", type_name(&game.state.phrase)),
    ];
    if let Some(events) = game.events() {
        let events = type_name(&type_names::list(&events.phrase));
        body.push(format!("pub events: {events},"));
    }
    body.extend(steps.kept.iter().map(|kept| {
        let kept_as = kept_type(game, kept, &type_name).name;
        format!("pub {}: Option<{kept_as}>,", snake_name(&kept.name))
    }));
    body.push("}".to_owned());
    let body = body.join("\n");
    let mut uses = vec!["use cucumber::World;".to_owned()];
    uses.extend(game_uses(game, &body, &type_name));
    Ok(block_text(&[uses.join("\n"), body]))
}

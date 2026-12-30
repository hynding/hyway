use super::{defaults_name, written_steps, Parsing, CUCUMBER, GAME_MODULE};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{
    block_text, game_type_names, is_mentioned, used_code, GameSteps, WrittenStep,
};
use crate::hyway::writing::typescript::{ExpressionWriter, STATE};
use crate::hyway::writing::{Game, Written};

/// The library functions the module's functions may call.
const CALLED: [&str; 2] = ["getRequiredItem", "getRequiredItems"];

/// A game's TypeScript parsing module: of the functions that read and write values as a scenario
/// writes them, the ones its steps name, under what they import.
pub fn parsing_code(game: &Game) -> Written {
    let steps = &GameSteps::new(game)?;
    let written = WrittenStep::bodies(&written_steps(steps)?);
    let scope = Scope::of_game(game);
    let expressions = &ExpressionWriter::new(&scope, STATE, STATE);
    let parsing = Parsing { steps, expressions };
    let code = used_code(&parsing.entries(), &written)?;
    let types = game_type_names(game, &code, &|phrase| expressions.type_name(phrase));
    let types: Vec<String> = types.into_iter().collect();
    let called = CALLED.into_iter().filter(|name| is_mentioned(&code, name));
    let called: Vec<&str> = called.collect();
    let defaults = defaults_name(&game.options.phrase);
    let mut imports = Vec::new();
    if is_mentioned(&code, "DataTable") {
        imports.push(format!("import type {{ DataTable }} from \"{CUCUMBER}\";"));
    }
    if !called.is_empty() {
        let called = called.join(", ");
        imports.push(format!("import {{ {called} }} from \"hyway/core\";"));
    }
    if is_mentioned(&code, &defaults) {
        imports.push(format!("import {{ {defaults} }} from \"{GAME_MODULE}\";"));
    }
    if !types.is_empty() {
        let types = types.join(", ");
        imports.push(format!("import type {{ {types} }} from \"{GAME_MODULE}\";"));
    }
    Ok(block_text(&[imports.join("\n"), code]))
}

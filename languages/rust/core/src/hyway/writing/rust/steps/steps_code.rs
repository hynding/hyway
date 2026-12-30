use super::{game_uses, use_line, written_steps, Parsing};
use crate::hyway::writing::rust::{ExpressionWriter, SELF};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, is_mentioned, world_name, GameSteps, WrittenStep};
use crate::hyway::writing::{Game, Written};

/// A game's Rust step definitions: one per step of its `## Steps`, under what they use from
/// cucumber, the game, the wrapped exports, its parsing module and its world.
pub fn steps_code(game: &Game) -> Written {
    let steps = &GameSteps::new(game)?;
    let written = written_steps(steps)?;
    let code = WrittenStep::bodies(&written);
    let scope = Scope::of_game(game);
    let expressions = &ExpressionWriter::new(&scope, SELF, SELF);
    let parsing = Parsing { steps, expressions };
    let parsing = parsing.entries().into_iter().map(|entry| entry.name);
    let words = game.file.steps.iter().map(|step| step.word.to_lowercase());
    let mut uses = Vec::new();
    if is_mentioned(&WrittenStep::headers(&written), "Step") {
        uses.push("use cucumber::gherkin::Step;".to_owned());
    }
    uses.extend(use_line("cucumber", words));
    uses.extend(game_uses(game, &code, &|phrase| {
        expressions.type_name(phrase)
    }));
    let is_used = |name: &String| is_mentioned(&code, name);
    let mut own = Vec::new();
    own.extend(use_line("crate::parsing", parsing.filter(is_used)));
    own.push(format!("use crate::world::{};", world_name(game)));
    let mut blocks = vec![uses.join("\n"), own.join("\n")];
    blocks.extend(written.iter().map(|step| step.text("}")));
    Ok(block_text(&blocks))
}

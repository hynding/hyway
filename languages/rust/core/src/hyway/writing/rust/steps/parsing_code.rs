use super::{game_uses, written_steps, Parsing};
use crate::hyway::writing::rust::{ExpressionWriter, SELF};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, is_mentioned, used_code, GameSteps, WrittenStep};
use crate::hyway::writing::{Game, Written};

const PANIC_USE: &str = "use std::panic::{catch_unwind, AssertUnwindSafe};";

/// A game's Rust parsing module: of the functions that read and write values as a scenario writes
/// them, the ones its steps name, under what they use.
pub fn parsing_code(game: &Game) -> Written {
    let steps = &GameSteps::new(game)?;
    let written = WrittenStep::bodies(&written_steps(steps)?);
    let scope = Scope::of_game(game);
    let expressions = &ExpressionWriter::new(&scope, SELF, SELF);
    let parsing = Parsing { steps, expressions };
    let code = used_code(&parsing.entries(), &written)?;
    let mut uses = Vec::new();
    if is_mentioned(&code, "Step") {
        uses.push("use cucumber::gherkin::Step;".to_owned());
    }
    uses.extend(game_uses(game, &code, &|phrase| {
        expressions.type_name(phrase)
    }));
    let is_catching = is_mentioned(&code, "catch_unwind");
    let standard = if is_catching { PANIC_USE } else { "" };
    Ok(block_text(&[standard.to_owned(), uses.join("\n"), code]))
}

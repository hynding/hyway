//! Writes the test files of a game as TypeScript.

mod expectations;
mod option_read;
mod parsing;
mod parsing_code;
mod parsing_names;
mod runner_code;
mod shape_table;
mod step_lines;
mod steps_code;
mod world_code;
mod written_steps;

pub use parsing_code::parsing_code;
pub use runner_code::runner_code;
pub use steps_code::steps_code;
pub use world_code::world_code;

use expectations::expected_lines;
use option_read::option_read;
use parsing::Parsing;
use shape_table::shape_table;
use step_lines::StepLines;
use written_steps::written_steps;

/// Where a game's tests find its module.
const GAME_MODULE: &str = "../src/index.ts";
const CUCUMBER: &str = "@cucumber/cucumber";

/// The name of the constant with the defaults of the options called `options`.
fn defaults_name(options: &str) -> String {
    format!("DEFAULT_{}", constant_name(options))
}

fn constant_name(phrase: &str) -> String {
    phrase.to_uppercase().replace(' ', "_")
}

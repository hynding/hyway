//! Writes the test files of a game as Rust.

mod expectations;
mod game_uses;
mod kept_type;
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

pub use game_uses::{export_uses, use_line};
pub use parsing_code::parsing_code;
pub use runner_code::runner_code;
pub use steps_code::steps_code;
pub use world_code::world_code;

use expectations::Expectations;
use game_uses::game_uses;
use kept_type::kept_type;
use option_read::option_read;
use parsing::Parsing;
use shape_table::shape_table;
use step_lines::StepLines;
use written_steps::written_steps;

/// The variable a step reads the game through.
const GAME: &str = "game";
/// What a step's function takes the scenario state as.
const WORLD: &str = "world";

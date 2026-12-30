//! What a game's `## Engine` says, worked out for the writers of what drives the game.

mod carried_types;
mod done;
mod engine_option;
mod engine_plan;
mod flat_inputs;
mod names;
mod shape_numbers;
mod shown;

pub use carried_types::carried_types;
pub use done::{Done, DoneInput, Given, InputKind};
pub use engine_plan::{engine_plan, EnginePlan};
pub use flat_inputs::{flat_inputs, FlatInput};
pub use names::{bound_name, game_class_name};
pub use shape_numbers::ShapeNumber;
pub use shown::{Shown, ShownKind};

//! What the writers of every language need to know of a game's steps before they are written.

mod comparison;
mod folders;
mod game_steps;
mod game_type_names;
mod kept_names;
mod mentioned;
mod parsing_entry;
mod pattern_parts;
mod placeholder;
mod placeholder_source;
mod scenario_steps;
mod sentence_parts;
mod step_body;
mod step_pattern;
mod table_cell;
mod unknown_step;
mod with_article;
mod world_reading;
mod written_form;
mod written_step;

pub use comparison::{comparison, Comparison};
pub use folders::{feature_path, features_folder, joined_words, world_name};
pub use game_steps::{GameSteps, StepPlan};
pub use game_type_names::game_type_names;
pub use kept_names::KeptName;
pub use mentioned::is_mentioned;
pub use parsing_entry::{used_code, ParsingEntry};
pub use pattern_parts::pattern_parts;
pub use placeholder::{Placeholder, PlaceholderUse};
pub use placeholder_source::PlaceholderSource;
pub use sentence_parts::cucumber_expression;
pub use step_body::{step_body, WorldName};
pub use table_cell::{is_named_shape, is_table_line, table_cell};
pub use unknown_step::refuse_unknown_steps;
pub use with_article::with_article;
pub use world_reading::is_held_in_world;
pub use written_form::{written_word, FormKind, WrittenForm};
pub use written_step::{block_text, WrittenStep};

/// The name of the last transition's events in the world.
pub const EVENTS: &str = "events";
/// The name of the game's options in the world.
pub const OPTIONS: &str = "options";
/// What a scenario writes where a value may be nothing and is, in quotes.
pub const NOTHING_TEXT: &str = "\"none\"";

//! Writes code from what a game's hyway files say. What every language needs to know of an item
//! before it is written is here; each language's own words are in its folder.

mod bound_types;
mod call_inputs;
mod change;
mod choice_word;
mod constant_value;
mod constants;
mod creation;
mod default_expressions;
mod drawing;
mod drawn_expressions;
mod empty_search;
mod engine;
mod event_word;
mod expressions;
mod filled_call;
mod game;
mod item_kinds;
mod items;
mod joined_conditions;
mod kept_parts;
mod local_words;
pub mod look;
mod math_side;
mod narrowed_name;
mod nearness;
mod ordered_topics;
pub mod pictures;
mod reference;
mod rule_shape;
/// The writer of Rust.
#[expect(
    clippy::too_many_arguments,
    reason = "Clippy counts `self`; no method here takes more than three beside it"
)]
pub mod rust;
mod scope;
mod sentences;
mod sifts;
mod singular;
mod state_operation;
mod stateless;
mod steps;
mod terms;
mod title_name;
mod type_of;
/// The writer of TypeScript.
#[expect(
    clippy::too_many_arguments,
    reason = "Clippy counts `self`; no method here takes more than three beside it"
)]
pub mod typescript;
mod used_imports;
mod written_order;

pub use game::Game;
pub use steps::{feature_path, refuse_unknown_steps};

use super::HywayError;

/// What writing gives: code, unless the hyway files say something that cannot be written.
type Written<T = String> = Result<T, HywayError>;

/// A refusal that says `message`, which starts with what hyway cannot do.
fn refusal(message: impl Into<String>) -> HywayError {
    HywayError::new(message)
}

/// `value`, or a refusal saying hyway cannot find `description` when there is none.
fn found<T>(value: Option<T>, description: impl FnOnce() -> String) -> Written<T> {
    value.ok_or_else(|| refusal(format!("hyway cannot find {}", description())))
}

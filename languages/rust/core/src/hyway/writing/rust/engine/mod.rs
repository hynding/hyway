//! Writes what drives a game's Rust from JavaScript: its bindings for WebAssembly.

mod bindings_code;
mod constructor;
mod does;
mod events;
mod flat_values;
mod shows;

pub use bindings_code::bindings_code;

use constructor::constructor;
use does::{done_method, reader_block, start_lines, StartOwner};
use events::event_blocks;
use flat_values::{push_lines, shared_blocks, type_block, FlatValue};
use shows::{shown_method, snapshot_method};

use super::{snake_name, variant, ExpressionWriter};
use crate::hyway::writing::Game;

/// The one number type a flat array is made of.
const FLAT: &str = "f64";
/// The type a host's seed comes in: a JavaScript number that is a whole one.
const SEED_TYPE: &str = "u32";
/// What the class calls the random it draws from and the options it was started with.
const RANDOM: &str = "rng";
const OPTIONS: &str = "options";

/// What every part of the bindings is written with: the game, and how its values are written.
#[derive(Clone, Copy)]
struct Binding<'b> {
    game: &'b Game,
    expressions: &'b ExpressionWriter<'b, 'b>,
}

/// The name of the function that reads a word of the choice `phrase`.
fn word_reader(phrase: &str) -> String {
    format!("parse_{}", snake_name(phrase))
}

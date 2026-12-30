//! Writes what a game's renderers drive: the interface and the engines, which are all TypeScript.

mod engine_code;
mod engine_types_code;
mod event_readers;
mod flat_read;
mod flat_readers;
mod rust_engine_code;

pub use engine_code::engine_code;
pub use engine_types_code::engine_types_code;
pub use rust_engine_code::rust_engine_code;

use event_readers::event_readers;
use flat_read::flat_read;
use flat_readers::flat_readers;

/// Where the engines find the game's module.
const GAME_MODULE: &str = "../typescript/src/index.ts";
/// What an engine is and gives, brought in from the interface beside it.
const ENGINE_IMPORT: &str = "import type { Engine, Snapshot } from \"./engine.ts\";";

/// The name the language's code calls a type by, by its phrase.
type TypeNamer<'n> = &'n dyn Fn(&str) -> String;

/// The function that reads a flat array as a list of the events of the type.
fn event_list_reader(type_name: &str) -> String {
    format!("get{type_name}List")
}

/// The list of a choice's words, in the order its flat places count them.
fn words_name(phrase: &str) -> String {
    format!("{}_WORDS", phrase.to_uppercase().replace(' ', "_"))
}

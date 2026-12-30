mod block;
mod board;
mod change_entry;
mod conditions;
mod doc_lines;
pub mod engine;
mod expression_writer;
mod file_code;
mod import_lines;
mod item_writer;
mod list_forms;
mod list_starts;
mod operand;
pub mod page;
mod sift_lines;
mod state_sentences;
pub mod steps;
mod text;
mod type_blocks;

pub use file_code::file_code;
pub use item_writer::item_code;

use block::block;
use change_entry::change_entry;
use doc_lines::doc_lines;
use expression_writer::ExpressionWriter;
use import_lines::import_lines;
use operand::operand;
use text::{quoted, text_code};

/// Prettier's print width in this repository.
const MAX_LINE_LENGTH: usize = 100;
const INDENT: &str = "  ";
/// The variable a state is read through, and what a transition with events returns it as.
const STATE: &str = "state";
/// The layout name of what a transition with events returns.
const RESULT: &str = "result";
/// What a transition with events returns when the layout gives it no name.
const DEFAULT_RESULT: &str = "TickResult";

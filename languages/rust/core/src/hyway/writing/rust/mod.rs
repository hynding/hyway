mod calls;
mod changes;
mod collected;
mod conditions;
mod declaration;
mod derives;
pub mod engine;
mod expression_writer;
mod file_code;
mod flowing_names;
mod item_writer;
mod list_forms;
mod list_items;
mod list_parts;
mod loops;
mod narrowing;
mod number_types;
mod numbers;
mod opaque_type;
mod operand;
mod ownership;
mod paired_item;
mod panics_section;
mod rules;
mod snake_name;
mod state_sentences;
pub mod steps;
mod taken_iterator;
mod type_blocks;
mod variant;
mod worked_numbers;

pub use file_code::file_code;
pub use item_writer::item_code;

use collected::{is_collected, uncollected};
use derives::derives;
use expression_writer::ExpressionWriter;
use flowing_names::flowing_names;
use list_items::ListItem;
use numbers::Numbers;
use opaque_type::is_opaque_type;
use operand::operand;
use ownership::Ownership;
use paired_item::{paired_item, PairedItem};
use panics_section::panics_section;
use snake_name::snake_name;
use taken_iterator::is_taking_iterator;
use type_blocks::type_blocks;
use variant::variant;

const INDENT: &str = "    ";
/// What this language's own words stand under in a hyway file.
const LANGUAGE: &str = "rust";
/// What a method reads the state through.
const SELF: &str = "self";
/// The variable a new state is kept in while the function that starts it goes on.
const NEW_STATE: &str = "state";
/// The type of a field kept in a collection that grows and shrinks at both ends.
const DEQUE: &str = "VecDeque";
/// The wrapping that takes the item at a place of a list, which Rust writes as an index.
const PLACED_ITEM: &str = "required item";
/// The phrase that counts a list's items.
const LENGTH: &str = "length";
/// What stands for an item or a number that is gone through but never read.
const UNREAD: &str = "_";

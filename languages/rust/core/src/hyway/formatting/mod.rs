//! Lays out hyway files one way, in today's words for the earlier ones that are still accepted.

mod aligned_tables;
mod bare_option_lines;
mod chunk;
mod formatted_chunk;
mod formatted_field;
mod formatted_fields;
mod formatted_front_matter;
mod formatted_heading;
mod formatted_input;
mod formatted_logic;
mod formatted_pairs;
mod formatted_scenario;
mod formatted_section;
mod formatted_sentences;
mod formatted_steps;
mod formatted_type;
mod hyway_chunks;
mod hyway_place;
mod introduced_words;
mod item_kinds;
mod line_tree;
mod ordered_sections;
mod quoted_parts;
mod section;
mod shortened_hyway;
mod shortened_lines;
mod vocabulary;

pub use formatted_front_matter::{formatted_front_matter, is_other_version};
pub use formatted_section::formatted_section;
pub use hyway_place::{hyway_place, HywayPlace};
pub use ordered_sections::ordered_sections;
pub use section::{section_blocks, sections};
pub use shortened_hyway::shortened_hyway;
pub use vocabulary::vocabulary;

use aligned_tables::aligned_tables;
use bare_option_lines::bare_option_lines;
use chunk::{Chunk, ChunkKind};
use formatted_chunk::formatted_chunk;
use formatted_field::formatted_field;
use formatted_fields::formatted_fields;
use formatted_heading::formatted_heading;
use formatted_input::formatted_input;
use formatted_logic::formatted_logic;
use formatted_pairs::formatted_pairs;
use formatted_scenario::formatted_scenario;
use formatted_sentences::formatted_sentences;
use formatted_steps::formatted_steps;
use formatted_type::formatted_type;
use hyway_chunks::{hyway_chunks, Context};
use introduced_words::introduced_words;
use item_kinds::{is_field_kind, is_logic_kind, kind_symbol};
use line_tree::{line_tree, tree_text, Line};
use quoted_parts::quoted_parts;
use section::{read_heading, Section};
use shortened_lines::shortened_lines;
use vocabulary::Vocabulary;

use super::type_names::YES_OR_NO as QUESTION;

/// What each level of a block is indented by.
const INDENT: &str = "    ";
/// What the type of a value that answers a question was called.
const EARLIER_QUESTION: &str = "boolean";

//! Writes the styles of a game's page, in CSS, from what its page has and what its `## Look` says.

mod base_styles;
mod layout_styles;
mod look_colour;
mod look_declarations;
mod look_selector;
mod page_styles;

pub use look_colour::look_colour;
pub use page_styles::page_styles;

use base_styles::base_styles;
use layout_styles::layout_styles;
use look_declarations::look_declarations;
use look_selector::look_selector;

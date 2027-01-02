//! Writes a game's page from its page file: `ui/page.ts`, and for each board an HTML file and one
//! that starts the game of each language. All of it is TypeScript or HTML.

mod actions;
mod answers;
mod clock_lines;
mod control_id;
mod digits;
mod escaped_html;
mod guide_html;
mod item_blocks;
mod kept_lines;
mod key_lines;
mod overlay_lines;
mod page_board;
mod page_code;
mod page_game;
mod page_html;
mod page_kept;
mod page_lines;
mod page_plan;
mod page_view;
mod page_writer;
mod picture_lines;
mod scene_lines;
mod setting_field;
mod setting_lines;
mod settings_html;
mod shown_lines;
mod start_code;
mod unknown_picture;
mod view_actions;
mod view_lines;

pub use escaped_html::escaped_html;
pub use page_board::{PageBoard, PAGE_BOARDS};
pub use page_code::page_code;
pub use page_game::is_usable_on_page;
pub use page_html::page_html;
pub use page_plan::PagePlan;
pub use page_writer::PageWriter;
pub use start_code::start_code;
pub use unknown_picture::refuse_unknown_pictures;

use control_id::control_id;
use digits::digits;
use page_kept::PageKept;
use page_view::PageView;
use setting_field::{SettingField, SettingKind};

use super::quoted;

/// What a page's state is called, in the sentences and in the written code.
const SNAPSHOT: &str = "snapshot";
/// The options a game has unless told otherwise.
const DEFAULTS: &str = "DEFAULT_OPTIONS";

//! Reads what a page file says beside its items: its `## Page`, its `## Pictures`, its `## Look`
//! and the `draw` sentences of its `## Board`.

mod drawing_ending;
mod guarded_text;
mod page_entries;
mod parsed_action;
mod parsed_drawing;
mod parsed_guide;
mod parsed_icons;
mod parsed_inks;
mod parsed_look;
mod parsed_motion;
mod parsed_overlay;
mod parsed_page;
mod parsed_page_button;
mod parsed_page_clock;
mod parsed_pictures;
mod parsed_settings;

pub use drawing_ending::is_drawing_ending_read;
pub use parsed_drawing::parsed_drawing;
pub use parsed_icons::parsed_icons;
pub use parsed_inks::parsed_inks;
pub use parsed_look::parsed_look;
pub use parsed_page::parsed_page;
pub use parsed_pictures::parsed_pictures;

use guarded_text::guarded_text;
use page_entries::{page_entries, page_refusal, PageEntry};
use parsed_action::parsed_action;
use parsed_guide::parsed_guide;
use parsed_motion::parsed_motion;
use parsed_overlay::parsed_overlay;
use parsed_page_button::parsed_page_button;
use parsed_page_clock::parsed_page_clock;
use parsed_settings::parsed_settings;

mod filled_template;
mod hyway_map;
mod map_keys;
mod map_reader;
mod mapped_item_name;
mod mapped_operation;
mod mapped_type;
mod namer;

pub use hyway_map::{HywayMap, Naming};
pub use map_reader::hyway_map;
pub use mapped_item_name::mapped_item_name;
pub use mapped_operation::mapped_operation;
pub use mapped_type::mapped_type;

use filled_template::filled_template;
use namer::Namer;

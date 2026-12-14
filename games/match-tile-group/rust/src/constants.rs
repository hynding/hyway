use crate::Side;

/// Every side, in the order that breaks ties between equally near sides.
pub const SIDES: [Side; 4] = [Side::Top, Side::Bottom, Side::Left, Side::Right];

pub const MIN_BOARD_LENGTH: usize = 3;
pub const MAX_BOARD_LENGTH: usize = 16;
pub const MIN_MATCH_SIZE: usize = 3;
pub const MAX_MATCH_SIZE: usize = 6;
pub const MIN_TILE_KINDS: usize = 3;
pub const MAX_TILE_KINDS: usize = 8;

/// Points per cleared tile, times the chain.
pub const POINTS_PER_TILE: u32 = 10;

/// Boards dealt before a new game gives up looking for one with a possible swap and starts over.
pub const MAX_DEAL_ATTEMPTS: usize = 1000;

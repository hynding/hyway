//! Fixed world geometry and physics. Distances are integer world units, times are ticks.
//! The view is 2400 x 1000 units: a wide 2.4:1 view, close to the 2.39:1 cinema ratio.
//! Altitude grows upward from the ground; x grows rightward across the view.

pub const TICKS_PER_SECOND: u32 = 60;

pub const VIEW_WIDTH: i32 = 2400;
pub const VIEW_HEIGHT: i32 = 1000;

pub const PLAYER_X: i32 = 480;
pub const PLAYER_WIDTH: i32 = 80;
pub const PLAYER_HEIGHT: i32 = 160;
pub const SLIDING_HEIGHT: i32 = 70;

/// Upward speed at the start of a jump; gravity takes it to an apex of 240 in 15 ticks.
pub const JUMP_VELOCITY: i32 = 30;
pub const GRAVITY: i32 = 2;
/// Downward speed that a slide in the air snaps to, so the player lands sooner.
pub const FAST_FALL_VELOCITY: i32 = 24;

pub const SLIDE_TICKS: u32 = 36;
pub const SHOOT_TICKS: u32 = 12;
pub const KICK_TICKS: u32 = 16;

/// How far behind the player a kick reaches.
pub const KICK_REACH: i32 = 70;
pub const KICK_HEIGHT: i32 = 120;

/// Altitude of the shot above the player's feet, standing and sliding.
pub const MUZZLE_HEIGHT: i32 = 100;
pub const SLIDING_MUZZLE_HEIGHT: i32 = 40;
pub const PROJECTILE_SPEED: i32 = 48;
pub const PROJECTILE_WIDTH: i32 = 24;
pub const PROJECTILE_HEIGHT: i32 = 12;

/// Obstacles this far past the left edge are dropped.
pub const REMOVE_MARGIN: i32 = 200;

pub const DISTANCE_PER_POINT: i64 = 10;
pub const POINTS_PER_DEFEAT: i64 = 50;

/**
 * Fixed world geometry and physics. Distances are integer world units, times are ticks.
 * The view is 2400 x 1000 units: a 2.4:1 letterbox, close to the 2.39:1 cinema ratio.
 * Altitude grows upward from the ground; x grows rightward across the view.
 */

export const TICKS_PER_SECOND = 60;

export const VIEW_WIDTH = 2400;
export const VIEW_HEIGHT = 1000;

export const PLAYER_X = 480;
export const PLAYER_WIDTH = 80;
export const PLAYER_HEIGHT = 160;
export const SLIDING_HEIGHT = 70;

/** Upward speed at the start of a jump; gravity takes it to an apex of 240 in 15 ticks. */
export const JUMP_VELOCITY = 30;
export const GRAVITY = 2;
/** Downward speed that a slide in the air snaps to, so the player lands sooner. */
export const FAST_FALL_VELOCITY = 24;

export const SLIDE_TICKS = 36;
export const SHOOT_TICKS = 12;
export const KICK_TICKS = 16;

/** How far behind the player a kick reaches. */
export const KICK_REACH = 70;
export const KICK_HEIGHT = 120;

/** Altitude of the shot above the player's feet, standing and sliding. */
export const MUZZLE_HEIGHT = 100;
export const SLIDING_MUZZLE_HEIGHT = 40;
export const PROJECTILE_SPEED = 48;
export const PROJECTILE_WIDTH = 24;
export const PROJECTILE_HEIGHT = 12;

/** Obstacles this far past the left edge are dropped. */
export const REMOVE_MARGIN = 200;

export const DISTANCE_PER_POINT = 10;
export const POINTS_PER_DEFEAT = 50;

import type { Animation } from "hyway/core";
import type { ObstacleKind } from "../typescript/src/index.ts";

/**
 * A horizontal strip of equal frames and the animations that play them. To use real art, drop a
 * sheet into `svg/` (or any image format the browser reads) and point `image` and the frame
 * lists at it; nothing else changes.
 */
export interface SpriteSheet {
  /** File name in `ui/svg/`. */
  image: string;
  frameCount: number;
  /** Size drawn in world units, anchored bottom-center on the entity's hit box. */
  drawWidth: number;
  drawHeight: number;
  /** Named animations; see `scene.ts` for the names each entity asks for, most specific first. */
  animations: Partial<Record<string, Animation>>;
}

const still = (frame: number): Animation => ({ frames: [frame], ticksPerFrame: 1, loop: false });

export const PLAYER_SHEET: SpriteSheet = {
  image: "player.svg",
  frameCount: 26,
  drawWidth: 107,
  drawHeight: 160,
  animations: {
    running: { frames: [0, 1, 2, 3], ticksPerFrame: 6, loop: true },
    jumping: still(4),
    falling: still(5),
    sliding: { frames: [6, 7], ticksPerFrame: 5, loop: true },
    shooting: { frames: [9, 8], ticksPerFrame: 6, loop: false },
    "jumping-shooting": still(10),
    "falling-shooting": still(10),
    "sliding-shooting": { frames: [6, 7], ticksPerFrame: 5, loop: true },
    kicking: { frames: [11, 12, 12, 11], ticksPerFrame: 4, loop: false },
    "sliding-kicking": { frames: [6, 7], ticksPerFrame: 5, loop: true },
    // Deaths play once, then hold their last frame; the game over screen waits for them.
    hit: still(13),
    "hit-hurdle": { frames: [14, 15, 16], ticksPerFrame: 8, loop: false },
    "hit-beam": { frames: [17, 18, 19], ticksPerFrame: 10, loop: false },
    "hit-drone": { frames: [20, 21, 20, 21, 20, 21, 22], ticksPerFrame: 5, loop: false },
    "hit-brute": { frames: [23, 23, 24, 25], ticksPerFrame: 9, loop: false },
  },
};

export const OBSTACLE_SHEETS: Record<ObstacleKind, SpriteSheet> = {
  hurdle: {
    image: "hurdle.svg",
    frameCount: 1,
    drawWidth: 60,
    drawHeight: 80,
    animations: { idle: still(0) },
  },
  beam: {
    image: "beam.svg",
    frameCount: 1,
    drawWidth: 140,
    drawHeight: 890,
    animations: { idle: still(0) },
  },
  drone: {
    image: "drone.svg",
    frameCount: 3,
    drawWidth: 90,
    drawHeight: 200,
    animations: { idle: { frames: [0, 1], ticksPerFrame: 4, loop: true }, defeated: still(2) },
  },
  brute: {
    image: "brute.svg",
    frameCount: 3,
    drawWidth: 100,
    drawHeight: 260,
    animations: { idle: { frames: [0, 1], ticksPerFrame: 7, loop: true }, defeated: still(2) },
  },
};

export const PROJECTILE_SHEET: SpriteSheet = {
  image: "projectile.svg",
  frameCount: 1,
  drawWidth: 24,
  drawHeight: 12,
  animations: { idle: still(0) },
};

import { getAnimationFrame } from "hyway/core";
import { VIEW_HEIGHT, VIEW_WIDTH } from "../typescript/src/constants.ts";
import type { Box, ObstacleView, PlayerView, Snapshot } from "./engine.ts";
import { OBSTACLE_SHEETS, PLAYER_SHEET, PROJECTILE_SHEET } from "./sprites.ts";
import type { SpriteSheet } from "./sprites.ts";

/** Screen y (from the top of the view) of altitude 0. */
export const GROUND_Y = 850;

/** A candidate animation name and the ticks it has been playing. */
export interface AnimationCue {
  name: string;
  ticks: number;
}

/** A sprite placed in the view: frame index and rectangle in world units, y down from the top. */
export interface SpritePlacement {
  frame: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Animations for the player, most specific first, so a sheet can define combined poses
 * ("jumping-shooting") or fall back to the attack or movement alone.
 */
export function playerCues(
  snapshot: Pick<Snapshot, "player" | "status" | "deathCause" | "deathTicks">,
): AnimationCue[] {
  if (snapshot.status === "lost") return deathCues(snapshot);
  const player: PlayerView = snapshot.player;
  const movement = { name: player.movement, ticks: player.movementTicks };
  if (player.attack === "none") return [movement];
  return [
    { name: `${player.movement}-${player.attack}`, ticks: player.attackTicks },
    { name: player.attack, ticks: player.attackTicks },
    movement,
  ];
}

/** The death animation for what hit the player (`hit-hurdle`, ...), falling back to a plain `hit`. */
function deathCues(snapshot: Pick<Snapshot, "deathCause" | "deathTicks">): AnimationCue[] {
  const hit = { name: "hit", ticks: snapshot.deathTicks };
  return snapshot.deathCause
    ? [{ name: `hit-${snapshot.deathCause}`, ticks: snapshot.deathTicks }, hit]
    : [hit];
}

/** Ticks the death animation plays before its last frame holds; 0 for a still frame. */
export function deathAnimationTicks(snapshot: Pick<Snapshot, "deathCause" | "deathTicks">): number {
  const cue = deathCues(snapshot).find((candidate) => PLAYER_SHEET.animations[candidate.name]);
  const animation = cue && PLAYER_SHEET.animations[cue.name];
  return animation ? animation.frames.length * animation.ticksPerFrame : 0;
}

export function obstacleCues(obstacle: ObstacleView): AnimationCue[] {
  const idle = { name: "idle", ticks: obstacle.ticks };
  return obstacle.defeated ? [{ name: "defeated", ticks: obstacle.ticks }, idle] : [idle];
}

/** Frame of the first cue the sheet has an animation for. Throws when it has none of them. */
export function spriteFrame(sheet: SpriteSheet, cues: readonly AnimationCue[]): number {
  for (const cue of cues) {
    const animation = sheet.animations[cue.name];
    if (animation) return getAnimationFrame(animation, cue.ticks);
  }
  throw new Error(
    `${sheet.image} has none of the animations ${cues.map((cue) => cue.name).join(", ")}`,
  );
}

/** Places a sheet's frame bottom-center on a hit box. */
export function placeSprite(sheet: SpriteSheet, box: Box, frame: number): SpritePlacement {
  return {
    frame,
    left: box.x + box.width / 2 - sheet.drawWidth / 2,
    top: GROUND_Y - box.altitude - sheet.drawHeight,
    width: sheet.drawWidth,
    height: sheet.drawHeight,
  };
}

/** Whether any part of a placement is inside the view, so off-screen sprites can be skipped. */
export function isPlacementVisible(placement: SpritePlacement): boolean {
  return (
    placement.left < VIEW_WIDTH &&
    placement.left + placement.width > 0 &&
    placement.top < VIEW_HEIGHT
  );
}

/** A sprite to draw: a stable key (to reuse DOM nodes), its sheet and where it goes. */
export interface SceneSprite {
  key: string;
  sheet: SpriteSheet;
  placement: SpritePlacement;
}

/** Every visible sprite in draw order: obstacles, shots, then the player on top. */
export function sceneSprites(snapshot: Snapshot): SceneSprite[] {
  const obstacles = snapshot.obstacles.map((obstacle) => {
    const sheet = OBSTACLE_SHEETS[obstacle.kind];
    return {
      key: `obstacle-${obstacle.id}`,
      sheet,
      placement: placeSprite(sheet, obstacle, spriteFrame(sheet, obstacleCues(obstacle))),
    };
  });
  const projectiles = snapshot.projectiles.map((projectile) => ({
    key: `projectile-${projectile.id}`,
    sheet: PROJECTILE_SHEET,
    placement: placeSprite(PROJECTILE_SHEET, projectile, 0),
  }));
  const playerFrame = spriteFrame(PLAYER_SHEET, playerCues(snapshot));
  const player = {
    key: "player",
    sheet: PLAYER_SHEET,
    placement: placeSprite(PLAYER_SHEET, snapshot.player, playerFrame),
  };
  return [...obstacles, ...projectiles, player].filter((sprite) =>
    isPlacementVisible(sprite.placement),
  );
}

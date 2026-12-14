import type { Rect } from "hyway/core";
import { REMOVE_MARGIN, VIEW_WIDTH } from "./constants.ts";
import type { Action, Approach, Obstacle, ObstacleKind } from "./types.ts";

export interface ObstacleSpec {
  width: number;
  height: number;
  /** Altitude of the obstacle's bottom edge. */
  altitude: number;
  approach: Approach;
  /** Extra speed toward the player on top of the scroll speed (ahead) or instead of it (behind). */
  drift: number;
  /** The action that removes it, or null when it can only be avoided. */
  defeatedBy: Action | null;
}

/**
 * One entry per kind, and the action each one calls for:
 * jump the hurdle, slide under the beam, shoot the drone, kick the brute chasing from behind.
 * Heights are set so that only that action gets past it.
 */
export const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleSpec> = {
  hurdle: { width: 60, height: 80, altitude: 0, approach: "ahead", drift: 0, defeatedBy: null },
  beam: { width: 140, height: 890, altitude: 110, approach: "ahead", drift: 0, defeatedBy: null },
  drone: { width: 90, height: 200, altitude: 60, approach: "ahead", drift: 3, defeatedBy: "shoot" },
  brute: { width: 100, height: 260, altitude: 0, approach: "behind", drift: 8, defeatedBy: "kick" },
};

/** Where an obstacle placed `offset` units into its wave starts. */
export function obstacleStartX(kind: ObstacleKind, offset: number): number {
  const spec = OBSTACLE_SPECS[kind];
  return spec.approach === "ahead" ? VIEW_WIDTH + offset : -spec.width - offset;
}

export function obstacleRect(obstacle: Obstacle): Rect {
  const spec = OBSTACLE_SPECS[obstacle.kind];
  return { x: obstacle.x, y: spec.altitude, width: spec.width, height: spec.height };
}

/** Moves one tick: defeated obstacles and ones ahead scroll left; active chasers close in from behind. */
export function movedObstacle(obstacle: Obstacle, speed: number): Obstacle {
  const spec = OBSTACLE_SPECS[obstacle.kind];
  const ticks = obstacle.ticks + 1;
  if (obstacle.defeated) return { ...obstacle, x: obstacle.x - speed, ticks };
  if (spec.approach === "behind") return { ...obstacle, x: obstacle.x + spec.drift, ticks };
  return { ...obstacle, x: obstacle.x - speed - spec.drift, ticks };
}

/** Defeated or passed obstacles leave once they are well past the left edge; active chasers never do. */
export function isObstacleGone(obstacle: Obstacle): boolean {
  const spec = OBSTACLE_SPECS[obstacle.kind];
  if (!obstacle.defeated && spec.approach === "behind") return false;
  return obstacle.x + spec.width < -REMOVE_MARGIN;
}

export function isObstacleDefeatableBy(obstacle: Obstacle, action: Action): boolean {
  return !obstacle.defeated && OBSTACLE_SPECS[obstacle.kind].defeatedBy === action;
}

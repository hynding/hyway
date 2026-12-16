import type { Rect } from "hyway/core";
import {
  FAST_FALL_VELOCITY,
  GRAVITY,
  JUMP_VELOCITY,
  KICK_HEIGHT,
  KICK_REACH,
  KICK_TICKS,
  MUZZLE_HEIGHT,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  PLAYER_X,
  SHOOT_TICKS,
  SLIDE_TICKS,
  SLIDING_HEIGHT,
  SLIDING_MUZZLE_HEIGHT,
} from "./constants.ts";
import type { Attack, GameEvent, Movement, Player } from "./types.ts";

export const NEW_PLAYER: Player = {
  altitude: 0,
  velocity: 0,
  movement: "running",
  movementTicks: 0,
  slideTicksLeft: 0,
  attack: "none",
  attackTicks: 0,
};

const ATTACK_TICKS: Record<Exclude<Attack, "none">, number> = {
  shooting: SHOOT_TICKS,
  kicking: KICK_TICKS,
};

export function isAirborne(player: Player): boolean {
  return player.altitude > 0 || player.velocity > 0;
}

function withMovement(player: Player, movement: Movement): Player {
  return movement === player.movement ? player : { ...player, movement, movementTicks: 0 };
}

/** Starts a jump from the ground (also out of a slide); null when already in the air. */
export function jumped(player: Player): Player | null {
  if (isAirborne(player)) return null;
  return withMovement({ ...player, velocity: JUMP_VELOCITY, slideTicksLeft: 0 }, "jumping");
}

/** Starts or extends a slide on the ground; null in the air. */
export function slid(player: Player): Player | null {
  if (isAirborne(player)) return null;
  return withMovement({ ...player, slideTicksLeft: SLIDE_TICKS }, "sliding");
}

/** Speeds up the fall so a slide pressed in the air lands sooner. */
export function fastFallen(player: Player): Player {
  return { ...player, velocity: Math.min(player.velocity, -FAST_FALL_VELOCITY) };
}

/** Starts an attack; null while another attack is still running. */
export function attacked(player: Player, attack: Exclude<Attack, "none">): Player | null {
  if (player.attack !== "none") return null;
  return { ...player, attack, attackTicks: 0 };
}

function stepAttack(player: Player): Player {
  if (player.attack === "none") return player;
  const attackTicks = player.attackTicks + 1;
  if (attackTicks >= ATTACK_TICKS[player.attack]) {
    return { ...player, attack: "none", attackTicks: 0 };
  }
  return { ...player, attackTicks };
}

function stepAir(player: Player): { player: Player; events: GameEvent[] } {
  const altitude = player.altitude + player.velocity;
  if (altitude <= 0) {
    return {
      player: withMovement({ ...player, altitude: 0, velocity: 0 }, "running"),
      events: [{ type: "land" }],
    };
  }
  const velocity = player.velocity - GRAVITY;
  return {
    player: withMovement({ ...player, altitude, velocity }, velocity > 0 ? "jumping" : "falling"),
    events: [],
  };
}

function stepGround(player: Player): Player {
  if (player.movement !== "sliding") return player;
  const slideTicksLeft = player.slideTicksLeft - 1;
  return withMovement({ ...player, slideTicksLeft }, slideTicksLeft > 0 ? "sliding" : "running");
}

/** Advances physics and timers by one tick. */
export function steppedPlayer(player: Player): { player: Player; events: GameEvent[] } {
  const counted = { ...player, movementTicks: player.movementTicks + 1 };
  const moved = isAirborne(counted)
    ? stepAir(counted)
    : { player: stepGround(counted), events: [] };
  return { player: stepAttack(moved.player), events: moved.events };
}

export function playerRect(player: Player): Rect {
  const height = player.movement === "sliding" ? SLIDING_HEIGHT : PLAYER_HEIGHT;
  return { x: PLAYER_X, y: player.altitude, width: PLAYER_WIDTH, height };
}

/** Area behind the player that a kick hits, while kicking. */
export function kickRect(player: Player): Rect {
  return {
    x: PLAYER_X - KICK_REACH,
    y: player.altitude,
    width: KICK_REACH + PLAYER_WIDTH / 2,
    height: KICK_HEIGHT,
  };
}

/** Altitude a shot leaves at. */
export function muzzleAltitude(player: Player): number {
  return player.altitude + (player.movement === "sliding" ? SLIDING_MUZZLE_HEIGHT : MUZZLE_HEIGHT);
}

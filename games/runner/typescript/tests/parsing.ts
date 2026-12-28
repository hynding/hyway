import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type {
  Action,
  GameEvent,
  GameStatus,
  Movement,
  ObstacleKind,
  Options,
} from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  "base speed": (value) => ({ baseSpeed: Number(value) }),
  "max speed": (value) => ({ maxSpeed: Number(value) }),
  "speed step": (value) => ({ speedStep: Number(value) }),
  "level distance": (value) => ({ levelDistance: Number(value) }),
  "base spawn gap": (value) => ({ baseSpawnGap: Number(value) }),
  "min spawn gap": (value) => ({ minSpawnGap: Number(value) }),
  "spawn gap step": (value) => ({ spawnGapStep: Number(value) }),
  "max wave size": (value) => ({ maxWaveSize: Number(value) }),
  "levels per wave size": (value) => ({ levelsPerWaveSize: Number(value) }),
  "action buffer ticks": (value) => ({ actionBufferTicks: Number(value) }),
};

/** Reads a two-column table of option names and values; the rest keep their defaults. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const read = OPTION_READERS[name];
    if (read === undefined) throw new Error(`unknown option "${name}"`);
    return { ...options, ...read(value) };
  }, DEFAULT_OPTIONS);
}

const STATUS_NAMES: Record<GameStatus, string> = {
  ready: "ready",
  playing: "playing",
  paused: "paused",
  lost: "lost",
};

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const ACTION_WORDS: Partial<Record<string, Action>> = {
  jump: "jump",
  slide: "slide",
  shoot: "shoot",
  kick: "kick",
};

/** Reads an action as a scenario writes it. */
export function parseAction(text: string): Action {
  const word = ACTION_WORDS[text];
  if (word === undefined) throw new Error(`unknown action "${text}"`);
  return word;
}

const OBSTACLE_KIND_WORDS: Partial<Record<string, ObstacleKind>> = {
  hurdle: "hurdle",
  beam: "beam",
  drone: "drone",
  brute: "brute",
};

/** Reads an obstacle kind as a scenario writes it. */
export function parseObstacleKind(text: string): ObstacleKind {
  const word = OBSTACLE_KIND_WORDS[text];
  if (word === undefined) throw new Error(`unknown obstacle kind "${text}"`);
  return word;
}

const OBSTACLE_KIND_NAMES: Record<ObstacleKind, string> = {
  hurdle: "hurdle",
  beam: "beam",
  drone: "drone",
  brute: "brute",
};

/** Writes an obstacle kind as a scenario writes it. */
export function obstacleKindName(obstacleKind: ObstacleKind): string {
  return OBSTACLE_KIND_NAMES[obstacleKind];
}

const MOVEMENT_NAMES: Record<Movement, string> = {
  running: "running",
  jumping: "jumping",
  falling: "falling",
  sliding: "sliding",
};

/** Writes a movement as a scenario writes it. */
export function movementName(movement: Movement): string {
  return MOVEMENT_NAMES[movement];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  jump: "jump",
  land: "land",
  slide: "slide",
  shoot: "shoot",
  kick: "kick",
  defeat: "defeat",
  spawn: "spawn",
  die: "die",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

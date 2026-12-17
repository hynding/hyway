import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem, getRequiredItems } from "hyway/core";
import type { GameEvent, GridPoint, Options, OverReason, Rng, Side, Tile } from "../src/index.ts";
import { SIDES } from "../src/index.ts";

const FIRST_TILE_LETTER = "A".charCodeAt(0);

/** Tiles are letters in scenarios: "A" is kind 0. */
export function parseTile(letter: string): Tile {
  return letter.charCodeAt(0) - FIRST_TILE_LETTER;
}

export function formatTile(tile: Tile): string {
  return String.fromCharCode(FIRST_TILE_LETTER + tile);
}

export function parseGrid(table: DataTable): Tile[][] {
  return table.raw().map((row) => row.map(parseTile));
}

export function formatGrid(grid: readonly (readonly Tile[])[]): string[][] {
  return grid.map((row) => row.map(formatTile));
}

export function parseSide(name: string): Side {
  if (!SIDES.includes(name as Side)) throw new Error(`unknown side "${name}"`);
  return name as Side;
}

/** Reads "x,y". */
export function parsePoint(text: string): GridPoint {
  const [x, y] = getRequiredItems(text.split(",").map(Number), 0, 2);
  return { x, y };
}

/** Reads "on" or "off". */
function parseSwitch(value: string): boolean {
  if (value !== "on" && value !== "off") throw new Error(`expected on or off, got "${value}"`);
  return value === "on";
}

/** Writes points as "x,y x,y". */
export function formatPoints(points: readonly GridPoint[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

const OPTION_PARSERS: Partial<Record<string, (value: string) => Options>> = {
  width: (value) => ({ width: Number(value) }),
  height: (value) => ({ height: Number(value) }),
  "match size": (value) => ({ matchSize: Number(value) }),
  "tile kinds": (value) => ({ tileKinds: Number(value) }),
  sides: (value) => ({ sides: value.split(",").map(parseSide) }),
  "move limit": (value) => ({ moveLimit: value === "none" ? null : Number(value) }),
  "box matches": (value) => ({ boxMatches: parseSwitch(value) }),
  "exploding boxes": (value) => ({ explodingBoxes: parseSwitch(value) }),
  "blast radius": (value) => ({ blastRadius: Number(value) }),
};

function parseOption(name: string, value: string): Options {
  const parse = OPTION_PARSERS[name];
  if (parse === undefined) throw new Error(`unknown match tile group option "${name}"`);
  return parse(value);
}

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    return { ...options, ...parseOption(name, value) };
  }, {});
}

/**
 * A random source that yields the given tiles in a loop, for `tileKinds` kinds: each value lands in
 * the middle of its kind's share of [0, 1).
 */
export function scriptedRandom(letters: string, tileKinds: number): Rng {
  const values = Array.from(letters, (letter) => letter).map(
    (letter) => (parseTile(letter) + 0.5) / tileKinds,
  );
  let next = 0;
  return () => getRequiredItem(values, next++ % values.length);
}

const OVER_REASONS: Record<OverReason, string> = {
  outOfMoves: "out of moves",
  noMatches: "no matches",
};

export function formatOverReason(reason: OverReason | null): string {
  return reason === null ? "none" : OVER_REASONS[reason];
}

export function formatEventTypes(events: readonly GameEvent[]): string {
  return events.map((event) => event.type).join(", ");
}

export function formatMovesLeft(movesLeft: number | null): string {
  return movesLeft === null ? "unlimited" : String(movesLeft);
}

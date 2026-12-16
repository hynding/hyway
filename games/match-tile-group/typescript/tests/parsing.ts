import type { DataTable } from "@cucumber/cucumber";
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
  const [x, y] = text.split(",").map(Number);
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

function parseOption(name: string, value: string): Options {
  switch (name) {
    case "width":
      return { width: Number(value) };
    case "height":
      return { height: Number(value) };
    case "match size":
      return { matchSize: Number(value) };
    case "tile kinds":
      return { tileKinds: Number(value) };
    case "sides":
      return { sides: value.split(",").map(parseSide) };
    case "move limit":
      return { moveLimit: value === "none" ? null : Number(value) };
    case "box matches":
      return { boxMatches: parseSwitch(value) };
    case "exploding boxes":
      return { explodingBoxes: parseSwitch(value) };
    case "blast radius":
      return { blastRadius: Number(value) };
    default:
      throw new Error(`unknown match tile group option "${name}"`);
  }
}

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table
    .raw()
    .reduce<Options>((options, [name, value]) => ({ ...options, ...parseOption(name, value) }), {});
}

/**
 * A random source that yields the given tiles in a loop, for `tileKinds` kinds: each value lands in
 * the middle of its kind's share of [0, 1).
 */
export function scriptedRandom(letters: string, tileKinds: number): Rng {
  const values = [...letters].map((letter) => (parseTile(letter) + 0.5) / tileKinds);
  let next = 0;
  return () => values[next++ % values.length];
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

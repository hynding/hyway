import { DEFAULT_OPTIONS, getCheckedOptions } from "../typescript/src/index.ts";
import type { Options, Side } from "../typescript/src/index.ts";

/** Everything the settings form controls: the game's options plus how the board is shown. */
export interface Settings {
  options: Options;
  /** Show each side's next tiles just outside the board. */
  shouldShowIncoming: boolean;
}

/** Settings read from a page's query string, with the problem that made them fall back to defaults. */
export interface LoadedSettings {
  settings: Settings;
  problem: string | null;
}

export const DEFAULT_SETTINGS: Settings = { options: DEFAULT_OPTIONS, shouldShowIncoming: true };

/** Every side, in the order the form lists them. */
export const SIDES: readonly Side[] = ["top", "bottom", "left", "right"];

const NO_LIMIT = "none";
const OPTION_KEYS = ["width", "height", "matchSize", "tileKinds", "blastRadius"] as const;
const SWITCH_KEYS = ["boxMatches", "explodingBoxes"] as const;
const ON = "1";
const OFF = "0";

function parseSides(text: string): Side[] {
  const names = text.split(",");
  return names.flatMap((name) => SIDES.filter((side) => side === name));
}

/** The defaults, with what the query string says in their place. */
function parseOptions(params: URLSearchParams): Options {
  const options: Options = { ...DEFAULT_OPTIONS };
  for (const key of OPTION_KEYS) {
    const value = params.get(key);
    if (value !== null) options[key] = Number(value);
  }
  for (const key of SWITCH_KEYS) {
    const value = params.get(key);
    if (value !== null) options[key] = value === ON;
  }
  const sides = params.get("sides");
  if (sides !== null) options.sides = parseSides(sides);
  const moveLimit = params.get("moveLimit");
  if (moveLimit !== null) options.moveLimit = moveLimit === NO_LIMIT ? null : Number(moveLimit);
  return options;
}

/** The game counts in whole numbers, so typed text that is not one is refused before it gets there. */
function hasWholeNumbers(options: Options): boolean {
  const counts = [...OPTION_KEYS.map((key) => options[key]), options.moveLimit ?? 0];
  return counts.every((count) => Number.isInteger(count) && count >= 0);
}

/** Checks options the way a new game would; returns the message of the first problem, or null. */
export function optionsProblem(options: Options): string | null {
  if (!hasWholeNumbers(options)) return "every number must be a whole number";
  try {
    getCheckedOptions(options);
    return null;
  } catch (error) {
    if (error instanceof RangeError) return error.message;
    throw error;
  }
}

/**
 * Reads settings from a page's query string. Invalid options give the defaults plus the problem,
 * which the settings form shows.
 */
export function settingsFromQuery(search: string): LoadedSettings {
  const params = new URLSearchParams(search);
  const options = parseOptions(params);
  const shouldShowIncoming = params.get("incoming") !== OFF;
  const problem = optionsProblem(options);
  if (problem !== null) return { settings: { ...DEFAULT_SETTINGS, shouldShowIncoming }, problem };
  return { settings: { options, shouldShowIncoming }, problem: null };
}

/** The page's query string for these settings, keeping its other parameters (such as the engine). */
export function settingsQuery({ options, shouldShowIncoming }: Settings, search: string): string {
  const params = new URLSearchParams(search);
  for (const key of OPTION_KEYS) params.set(key, String(options[key]));
  for (const key of SWITCH_KEYS) params.set(key, options[key] ? ON : OFF);
  params.set("sides", options.sides.join(","));
  params.set("moveLimit", options.moveLimit === null ? NO_LIMIT : String(options.moveLimit));
  params.set("incoming", shouldShowIncoming ? ON : OFF);
  return `?${params.toString().replaceAll("%2C", ",")}`;
}

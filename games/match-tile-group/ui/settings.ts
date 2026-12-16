import { DEFAULT_OPTIONS, SIDES } from "../typescript/src/index.ts";
import { resolveOptions } from "../typescript/src/options.ts";
import type { Options, Side } from "./engine.ts";

/** Everything the settings form controls: the game's options plus how the board is shown. */
export interface Settings {
  options: Required<Options>;
  /** Show each side's next tiles just outside the board. */
  shouldShowIncoming: boolean;
}

/** Settings read from a page's query string, with the problem that made them fall back to defaults. */
export interface LoadedSettings {
  settings: Settings;
  problem: string | null;
}

export const DEFAULT_SETTINGS: Settings = { options: DEFAULT_OPTIONS, shouldShowIncoming: true };

const NO_LIMIT = "none";
const OPTION_KEYS = ["width", "height", "matchSize", "tileKinds", "blastRadius"] as const;
const SWITCH_KEYS = ["boxMatches", "explodingBoxes"] as const;
const ON = "1";
const OFF = "0";

/** Writes the options as a query string; the Rust engine reads the same format. */
export function optionsQuery(options: Required<Options>): string {
  const params = new URLSearchParams();
  for (const key of OPTION_KEYS) params.set(key, String(options[key]));
  for (const key of SWITCH_KEYS) params.set(key, options[key] ? ON : OFF);
  params.set("sides", options.sides.join(","));
  params.set("moveLimit", options.moveLimit === null ? NO_LIMIT : String(options.moveLimit));
  return params.toString().replaceAll("%2C", ",");
}

function parseSides(text: string): Side[] {
  return text.split(",").filter((name): name is Side => SIDES.includes(name as Side));
}

function parseOptions(params: URLSearchParams): Options {
  const options: Options = {};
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

/** Checks options the way a new game would; returns the message of the first problem, or null. */
export function optionsProblem(options: Options): string | null {
  try {
    resolveOptions(options);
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
  const shouldShowIncoming = params.get("incoming") !== "0";
  const problem = optionsProblem(options);
  if (problem !== null) return { settings: { ...DEFAULT_SETTINGS, shouldShowIncoming }, problem };
  return { settings: { options: resolveOptions(options), shouldShowIncoming }, problem: null };
}

/** The page's query string for these settings, keeping its other parameters (such as the engine). */
export function settingsQuery(settings: Settings, search: string): string {
  const params = new URLSearchParams(search);
  for (const [key, value] of new URLSearchParams(optionsQuery(settings.options))) {
    params.set(key, value);
  }
  params.set("incoming", settings.shouldShowIncoming ? "1" : "0");
  return `?${params.toString().replaceAll("%2C", ",")}`;
}

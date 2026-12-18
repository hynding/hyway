import type { DataTable } from "@cucumber/cucumber";
import type { Critter, Kind, Options } from "../src/index.ts";

const KINDS: readonly Kind[] = ["left", "right", "stray"];

const OPTION_KEYS: Readonly<Record<string, keyof Options>> = {
  rounds: "rounds",
  "pen size": "penSize",
  "stray chance": "strayChance",
  spread: "spread",
};

/** Reads a canonical kind word: "left", "right" or "stray". */
export function parseKind(word: string): Kind {
  const kind = KINDS.find((candidate) => candidate === word);
  if (kind === undefined) throw new Error(`unknown kind "${word}"`);
  return kind;
}

/** Reads "0.2,0.3,0.4". */
export function parseFeatures(text: string): number[] {
  return text.split(",").map(Number);
}

/** Options from a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  const options: Record<string, number> = {};
  for (const [name = "", value = ""] of table.raw()) {
    const key = OPTION_KEYS[name];
    if (key === undefined) throw new Error(`unknown option "${name}"`);
    options[key] = Number(value);
  }
  return options;
}

/** Critters from a table of pen, then each feature, with a header row. */
export function parsePens(table: DataTable): Critter[] {
  return table
    .raw()
    .slice(1)
    .map(([pen = "", ...features]) => ({ kind: parseKind(pen), features: features.map(Number) }));
}

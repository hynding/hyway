import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItem, getRequiredItems } from "hyway/core";
import { DEFAULT_OPTIONS } from "../src/index.ts";
import type { Critter, GameEvent, GameStatus, Kind, Options } from "../src/index.ts";

const OPTION_READERS: Partial<Record<string, (value: string) => Partial<Options>>> = {
  rounds: (value) => ({ rounds: Number(value) }),
  "pen size": (value) => ({ penSize: Number(value) }),
  "stray chance": (value) => ({ strayChance: Number(value) }),
  spread: (value) => ({ spread: Number(value) }),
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

const KIND_WORDS: Partial<Record<string, Kind>> = { left: "left", right: "right", stray: "stray" };

/** Reads a kind as a scenario writes it. */
export function parseKind(text: string): Kind {
  const word = KIND_WORDS[text];
  if (word === undefined) throw new Error(`unknown kind "${text}"`);
  return word;
}

const KIND_NAMES: Record<Kind, string> = { left: "left", right: "right", stray: "stray" };

/** Writes a kind as a scenario writes it. */
export function kindName(kind: Kind): string {
  return KIND_NAMES[kind];
}

const STATUS_NAMES: Record<GameStatus, string> = {
  playing: "playing",
  won: "won",
  lost: "lost",
  tied: "tied",
};

/** Writes a status as a scenario writes it. */
export function statusName(status: GameStatus): string {
  return STATUS_NAMES[status];
}

const EVENT_NAMES: Record<GameEvent["type"], string> = {
  sorted: "sorted",
  penned: "penned",
  over: "over",
};

/** Writes an event as a scenario writes it. */
export function eventName(event: GameEvent): string {
  return EVENT_NAMES[event.type];
}

/** Reads the step's table: a critter per row, under the names of its fields. */
export function parseCritterTable(table: DataTable): Critter[] {
  const [names = [], ...rows] = table.raw();
  return rows.map((row) => {
    const read = (name: string): string => getRequiredItem(row, names.indexOf(name));
    return {
      look: read("look").split(",").map(Number),
      kind: parseKind(read("kind")),
    };
  });
}

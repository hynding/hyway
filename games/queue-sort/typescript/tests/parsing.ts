import type { DataTable } from "@cucumber/cucumber";
import { getRequiredItems } from "hyway/core";
import type { GameEvent, Item, Options, Pour, Queue } from "../src/index.ts";

const EMPTY_SLOT = ".";
const FIRST_KIND = "A".charCodeAt(0);
const QUEUE_SEPARATOR = "/";
const ITEM_SEPARATOR = ",";
const POUR_SEPARATOR = ">";

/** Queues as rows of slots, bottom first, with "." for an empty slot. */
export interface QueueRows {
  queues: Item[][];
  queueSize: number;
}

/** A letter names a kind: "A" is 0. */
export function parseItem(letter: string): Item {
  return letter.charCodeAt(0) - FIRST_KIND;
}

export function formatItem(item: Item): string {
  return String.fromCharCode(FIRST_KIND + item);
}

function parseRows(rows: readonly (readonly string[])[]): QueueRows {
  return {
    queues: rows.map((row) => row.filter((slot) => slot !== EMPTY_SLOT).map(parseItem)),
    queueSize: rows[0]?.length ?? 0,
  };
}

/** Reads a queues table: one queue per row. */
export function parseQueueTable(table: DataTable): QueueRows {
  return parseRows(table.raw());
}

/** Reads a queues string such as "A,B/.,.": "/" between queues and "," between slots. */
export function parseQueueText(text: string): QueueRows {
  if (text === "") return { queues: [], queueSize: 0 };
  return parseRows(text.split(QUEUE_SEPARATOR).map((queue) => queue.split(ITEM_SEPARATOR)));
}

/** Writes queues in the table notation, so failures read like the scenario. */
export function formatQueues(queues: readonly Queue[], queueSize: number): string {
  return queues
    .map((queue) =>
      Array.from({ length: queueSize }, (_, slot) => {
        const item = queue[slot];
        return item === undefined ? EMPTY_SLOT : formatItem(item);
      }).join(" "),
    )
    .join("\n");
}

/** Writes pours as "1>5,2>1", counting queues from 1. */
export function formatPours(pours: readonly Pour[]): string {
  return pours.map((pour) => `${pour.from + 1}${POUR_SEPARATOR}${pour.to + 1}`).join(",");
}

const OPTION_PARSERS: Partial<Record<string, (value: number) => Options>> = {
  "queue size": (value) => ({ queueSize: value }),
  kinds: (value) => ({ kinds: value }),
  "empty queues": (value) => ({ emptyQueues: value }),
};

/** Reads a two-column table of canonical option names and values. */
export function parseOptions(table: DataTable): Options {
  return table.raw().reduce<Options>((options, row) => {
    const [name, value] = getRequiredItems(row, 0, 2);
    const parse = OPTION_PARSERS[name];
    if (parse === undefined) throw new Error(`unknown queue sort option "${name}"`);
    return { ...options, ...parse(Number(value)) };
  }, {});
}

/** Canonical event name used in scenarios, e.g. "pour". */
export function eventName(event: GameEvent): string {
  return event.type;
}

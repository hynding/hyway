import type { HywayEngine } from "../HywayEngine.js";
import { getCaptures } from "./getCaptures.js";

type Pair = HywayEngine["shows"][number];

/** `key: value`, or a key alone; what stands before it says how deep the line is. */
const LINE = /^( *)([^:]+?)(?:: *(.*))?$/;
const SEPARATOR = /, */;
const EVENTS = "events";

interface EngineLine {
  readonly isInner: boolean;
  readonly key: string;
  readonly value: string;
}

const getLine = (line: string): EngineLine => {
  const [indent = "", key = "", value = ""] = getCaptures(LINE, line) ?? [];
  return { isInner: indent !== "", key, value };
};

/** The lines indented under the line that is `label` alone, as names and what they stand for. */
const getPairs = (lines: readonly EngineLine[], label: string): Pair[] => {
  const start = lines.findIndex((line) => !line.isInner && line.key === label);
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => !line.isInner);
  return (end < 0 ? rest : rest.slice(0, end)).map(({ key, value }) => ({
    name: key,
    source: value === "" ? key : value,
  }));
};

/** Whether the engine reports: `reports: events`, the one thing there is to report. */
const getIsReporting = (reported: string): boolean => {
  if (reported !== "" && reported !== EVENTS) {
    throw new RangeError(`hyway cannot report "${reported}" through an engine: only events`);
  }
  return reported === EVENTS;
};

/**
 * Reads an engine block: `options` (names parted by commas), `random` (a phrase),
 * `reports: events`, and under `shows` and `does` one line each of `name` or
 * `name: what it stands for`. Throws a RangeError when it reports anything but events.
 */
export function getParsedEngine(text: string): HywayEngine {
  const lines = text.split("\n").map(getLine);
  const getValue = (label: string): string =>
    lines.find((line) => !line.isInner && line.key === label)?.value ?? "";
  const options = getValue("options");
  return {
    options: options === "" ? [] : options.split(SEPARATOR),
    random: getValue("random"),
    isReporting: getIsReporting(getValue("reports")),
    shows: getPairs(lines, "shows"),
    does: getPairs(lines, "does"),
  };
}

import type { HywayExport } from "../HywayExport.js";
import { getCaptures } from "./getCaptures.js";

const REACHED = /^In (\w+), (\S+) from (\S+)$/;
const CALLED_AS = /^called as (.+)$/;

/**
 * Reads the lines under `Wraps`: one export per language, with its `called as` line if any.
 * The other lines (`because`, `written as`, `equal by`) say nothing a call needs.
 */
export function getParsedWraps(lines: readonly string[]): Record<string, HywayExport> {
  const wraps = new Map<string, HywayExport>();
  let latest = "";
  for (const line of lines.map((indented) => indented.trim())) {
    const reached = getCaptures(REACHED, line);
    const calledAs = getCaptures(CALLED_AS, line)?.[0];
    const wrapped = wraps.get(latest);
    if (reached !== null) {
      const [language = "", name = "", module = ""] = reached;
      wraps.set(language, { name, module, calledAs: null });
      latest = language;
    } else if (calledAs !== undefined && wrapped !== undefined) {
      wraps.set(latest, { ...wrapped, calledAs });
    }
  }
  return Object.fromEntries(wraps);
}

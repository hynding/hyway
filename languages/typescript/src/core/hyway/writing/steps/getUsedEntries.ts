import type { HywayParsingEntry } from "./HywayParsingEntry.js";
import { isMentioned } from "./isMentioned.js";

/** The entries that step `code` names, and those that one of them names in turn. */
export function getUsedEntries(
  entries: readonly HywayParsingEntry[],
  code: string,
): HywayParsingEntry[] {
  const named = entries.filter(({ name }) => isMentioned(code, name));
  const lines = named.flatMap((entry) => entry.getLines());
  const whole = [code, ...lines].join("\n");
  return entries.filter(({ name }) => isMentioned(whole, name));
}

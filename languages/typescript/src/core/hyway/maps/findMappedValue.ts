import type { HywayMap } from "./HywayMap.js";

/** What the map writes for the word `yes`, `no` or `nothing`; null for any other word. */
export function findMappedValue(word: string, { values }: HywayMap): string | null {
  const texts: Partial<Record<string, string>> = values;
  return texts[word] ?? null;
}

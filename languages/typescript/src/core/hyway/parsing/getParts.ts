import { getMasked } from "./getMasked.js";

/** The parts of `text` between what `separator`, a global pattern, matches outside parentheses. */
export function getParts(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let start = 0;
  for (const { 0: found, index } of getMasked(text).matchAll(separator)) {
    parts.push(text.slice(start, index));
    start = index + found.length;
  }
  return [...parts, text.slice(start)];
}

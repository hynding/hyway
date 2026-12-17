import { isJsonText } from "./characters/index.js";
import type { YamlCursor } from "./YamlCursor.js";

/** The text between `start` and `end`, which must hold only JSON-compatible characters. */
export function captureJson(cursor: YamlCursor, start: number, end: number): string {
  const text = cursor.input.slice(start, end);
  if (!isJsonText(text)) cursor.failAt(start, "expected valid JSON character");
  return text;
}

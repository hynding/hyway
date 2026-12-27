import { getFilledTemplate } from "./getFilledTemplate.js";
import type { HywayMap } from "./HywayMap.js";

/** An operation as the map writes it, with the code of each value it works on. */
export function getMappedOperation(
  { operations }: HywayMap,
  operation: keyof HywayMap["operations"],
  codes: Readonly<Record<string, string>>,
): string {
  return getFilledTemplate(operations[operation], codes);
}

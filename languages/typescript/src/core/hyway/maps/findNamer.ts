import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";

type GetName = (phrase: string) => string;

const START_END = " + ";
const CASINGS = new Map<string, GetName>([
  ["camelCase", toCamelCase],
  ["PascalCase", toPascalCase],
  ["snake_case", (phrase) => phrase.replaceAll(" ", "_")],
  ["UPPER_SNAKE_CASE", (phrase) => phrase.toUpperCase().replaceAll(" ", "_")],
]);

/**
 * What names a phrase by a map's `rule`: a casing (`PascalCase`), or how the name starts and
 * a casing for the phrase after it (`get + PascalCase`). Null when the rule names no casing.
 */
export function findNamer(rule: string): GetName | null {
  const place = rule.indexOf(START_END);
  const start = rule.slice(0, Math.max(place, 0));
  const toCased = CASINGS.get(place < 0 ? rule : rule.slice(place + START_END.length));
  return toCased === undefined ? null : (phrase) => `${start}${toCased(phrase)}`;
}

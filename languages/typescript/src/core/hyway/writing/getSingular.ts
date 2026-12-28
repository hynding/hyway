import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/** How plurals end, each with what the word ends in for one thing. */
const ENDINGS = [
  ["ies", "y"],
  ["es", ""],
  ["s", ""],
] as const;

/** The type a plural (`list moves`, `counts`) stands for several of; "" when the scope has none. */
export function getSingular(scope: HywayScope, plural: string): string {
  const singulars = ENDINGS.filter(([ending]) => plural.endsWith(ending)).map(
    ([ending, single]) => `${plural.slice(0, -ending.length)}${single}`,
  );
  return singulars.find((name) => typeNames.isNumber(name) || scope.items.has(name)) ?? "";
}

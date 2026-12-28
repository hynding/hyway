import { getHostInputs } from "./getHostInputs.js";
import type { HywayDone } from "./HywayDone.js";
import type { HywayShapeNumber } from "./HywayShapeNumber.js";

/**
 * One value a flat API takes for a host's input: `name` is what it is called there, `input`
 * the input it is of, and `number` its place in that input's shape, null for a number or a word.
 */
interface HywayFlatInput {
  readonly name: string;
  readonly input: HywayDone["inputs"][number];
  readonly number: HywayShapeNumber | null;
}

/** What a flat API takes for one thing an engine does: a shape comes as each of its numbers. */
export function getFlatInputs(done: HywayDone): HywayFlatInput[] {
  return getHostInputs(done).flatMap((input): HywayFlatInput[] => {
    if (input.kind !== "shape") return [{ name: input.name, input, number: null }];
    return input.numbers.map((number) => ({
      name: [input.name, ...number.path].join(" "),
      input,
      number,
    }));
  });
}

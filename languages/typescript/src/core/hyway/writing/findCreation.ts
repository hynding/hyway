import type { HywaySentence } from "../HywaySentence.js";
import type { HywayCreation } from "./HywayCreation.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";

type Setting = Extract<HywaySentence, { kind: "set" }>;

/** Whether the sentence may come before there is a state: a `let`, or a `set` with no guard. */
const isOpening = (sentence: HywaySentence): boolean =>
  sentence.kind === "let" || (sentence.kind === "set" && sentence.guard === null);

/**
 * How the scope's item starts a new state, or null when its kind is not one that does. It
 * has no state until every field is set, or given by an input of the same name (`new game`
 * takes the `options`). Throws a RangeError when a field is not set before the first
 * sentence that is neither a `let` nor a `set`.
 */
export function findCreation(scope: HywayScope): HywayCreation | null {
  const { item, state } = scope;
  if (!itemKinds.isCreation(item.kind)) return null;
  const given = new Set(item.inputs.map((input) => input.name));
  const run = item.sentences.findIndex((sentence) => !isOpening(sentence));
  const opening = item.sentences.slice(0, run < 0 ? item.sentences.length : run);
  const end = opening.findLastIndex((sentence) => sentence.kind === "set") + 1;
  const first = opening.slice(0, end);
  const sets = new Map(
    first.flatMap((sentence): [string, Setting][] =>
      sentence.kind === "set" ? [[sentence.field, sentence]] : [],
    ),
  );
  const missing = state.fields.find(({ name }) => !given.has(name) && !sets.has(name));
  if (missing !== undefined) {
    throw new RangeError(
      `hyway cannot write "${item.phrase}": it does not set "${missing.name}" before the state is used`,
    );
  }
  return {
    lets: first.filter((sentence) => sentence.kind === "let"),
    sets,
    rest: item.sentences.slice(end),
  };
}

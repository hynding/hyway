import type { HywaySentence } from "../HywaySentence.js";
import type { HywayCreation } from "./HywayCreation.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";

type Setting = Extract<HywaySentence, { kind: "set" }>;

/** Whether the sentence may come before there is a state, and needs none. */
const isStatelessSentence = (sentence: HywaySentence): boolean =>
  sentence.kind === "let" || sentence.kind === "refuse";

/** The state another creation gives, when that is how the scope's item starts; null otherwise. */
const findStarted = (scope: HywayScope): HywayCreation | null => {
  const { sentences } = scope.item;
  const place = sentences.findIndex((sentence) => !isStatelessSentence(sentence));
  const start = sentences[place];
  if (start?.kind !== "do" || start.guard !== null) return null;
  if (!itemKinds.isCreation(scope.items.get(start.phrase)?.kind ?? "")) return null;
  const opening = sentences.slice(0, place);
  return { opening, start, sets: new Map(), rest: sentences.slice(place + 1) };
};

/** The sentences before the state exists, up to the one that sets the last field left. */
const getBuilt = (scope: HywayScope): HywayCreation => {
  const { item, state } = scope;
  const given = new Set(item.inputs.map((input) => input.name));
  const missing = new Set(state.fields.map(({ name }) => name).filter((name) => !given.has(name)));
  const sets = new Map<string, Setting>();
  const opening: HywaySentence[] = [];
  let taken = 0;
  for (const sentence of item.sentences) {
    if (missing.size === 0) break;
    const isSetting = sentence.kind === "set" && sentence.guard === null;
    if (!isSetting && !isStatelessSentence(sentence)) break;
    taken += 1;
    if (isSetting) {
      sets.set(sentence.field, sentence);
      missing.delete(sentence.field);
    } else {
      opening.push(sentence);
    }
  }
  const [unset] = missing;
  if (unset !== undefined) {
    throw new RangeError(
      `hyway cannot write "${item.phrase}": it does not set "${unset}" before the state is used`,
    );
  }
  return { opening, start: null, sets, rest: item.sentences.slice(taken) };
};

/**
 * How the scope's item starts a new state, or null when its kind is not one that does. It
 * starts with what another creation gives (`do start level with level`), or it has no state
 * until every field is set, or given by an input of the same name (`new game` takes the
 * `options`). Throws a RangeError when a field is not set before the first sentence that is
 * neither a `set`, a `let` nor a `refuse`.
 */
export function findCreation(scope: HywayScope): HywayCreation | null {
  if (!itemKinds.isCreation(scope.item.kind)) return null;
  return findStarted(scope) ?? getBuilt(scope);
}

import type { HywayItem } from "../../HywayItem.js";
import { getAllSentences } from "../getAllSentences.js";
import { itemKinds } from "../itemKinds.js";
import { TypeScriptTypes } from "../TypeScriptTypes.js";
import { TypeScriptWriter } from "../TypeScriptWriter.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** The kinds a page with a state of its own may define beside them: the state and its options. */
const STATE_KINDS: ReadonlySet<string> = new Set(["$", "*"]);

/** The item a page may not define, or undefined: one that changes something it does not have. */
const findOther = ({ file, view }: HywayPagePlan): HywayItem | undefined =>
  file.items.find(({ kind }) => {
    if (view !== null && (itemKinds.isStateful(kind) || STATE_KINDS.has(kind))) return false;
    return itemKinds.isStateful(kind) || !(itemKinds.isWritten(kind) || itemKinds.isConstant(kind));
  });

/** Refuses a page's transition that changes what is the game's. */
const refuseForeignChanges = ({ view }: HywayPagePlan, { phrase, sentences }: HywayItem): void => {
  const own = new Set(view?.fields.map(({ name }) => name));
  for (const sentence of getAllSentences(sentences)) {
    if (sentence.kind !== "set" && sentence.kind !== "add") continue;
    if (own.has(sentence.field)) continue;
    throw new RangeError(
      `hyway cannot change "${sentence.field}" in "${phrase}": it is not the page's own`,
    );
  }
};

/**
 * What a page file defines for itself, each as its code: its constants, then its functions and
 * predicates, which read a snapshot where a game's read its state, and the transitions of a page
 * with a state of its own. Throws a RangeError for any other kind of item, since a page without
 * one changes nothing itself, and for a transition that changes what is the game's.
 */
export function getPageItemBlocks(plan: HywayPagePlan): string[] {
  const { game, file, scope, expressions } = plan;
  const { items } = file;
  const other = findOther(plan);
  if (other !== undefined) {
    throw new RangeError(
      `hyway cannot write "${other.phrase}" in a page, which only works out what it shows`,
    );
  }
  // The page's constants alone, written the way a topic's are.
  const constants = new TypeScriptTypes(
    {
      ...game,
      items: scope.items,
      file: { ...game.file, items: [], topics: [] },
      topics: [{ ...file, page: null }],
    },
    expressions,
  );
  const written = items.filter(
    ({ kind }) => itemKinds.isWritten(kind) && !itemKinds.isCreation(kind),
  );
  for (const item of written) refuseForeignChanges(plan, item);
  return [
    ...constants.getBlocks().map((lines) => lines.join("\n")),
    ...written.map((item) =>
      new TypeScriptWriter({
        ...scope,
        item: { ...item, isPrivate: true },
        locals: new Map(),
      }).writeItem(),
    ),
  ];
}

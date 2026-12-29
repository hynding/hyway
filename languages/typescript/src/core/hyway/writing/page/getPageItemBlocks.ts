import { itemKinds } from "../itemKinds.js";
import { TypeScriptTypes } from "../TypeScriptTypes.js";
import { TypeScriptWriter } from "../TypeScriptWriter.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * What a page file defines for itself, each as its code: its constants, then its functions and
 * predicates, which read a snapshot where a game's read its state. Throws a RangeError for any
 * other kind of item, since a page changes nothing itself.
 */
export function getPageItemBlocks({ game, file, scope, expressions }: HywayPagePlan): string[] {
  const { items } = file;
  const other = items.find(
    ({ kind }) =>
      itemKinds.isStateful(kind) || !(itemKinds.isWritten(kind) || itemKinds.isConstant(kind)),
  );
  if (other !== undefined) {
    throw new RangeError(
      `hyway cannot write "${other.phrase}" in a page, which only works out what it shows`,
    );
  }
  // The page's constants alone, written the way a topic's are.
  const constants = new TypeScriptTypes(
    {
      ...game,
      file: { ...game.file, items: [], topics: [] },
      topics: [{ ...file, page: null }],
    },
    expressions,
  );
  return [
    ...constants.getBlocks().map((lines) => lines.join("\n")),
    ...items
      .filter(({ kind }) => itemKinds.isWritten(kind))
      .map((item) =>
        new TypeScriptWriter({
          ...scope,
          item: { ...item, isPrivate: true },
          locals: new Map(),
        }).writeItem(),
      ),
  ];
}

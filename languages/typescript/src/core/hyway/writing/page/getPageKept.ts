import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayFile } from "../../HywayFile.js";
import type { HywayPage } from "../../HywayPage.js";
import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import { getHeldExpressions } from "../getHeldExpressions.js";
import { getReadNames } from "../getReadNames.js";
import { typeNames } from "../typeNames.js";
import { getAsked } from "./getAsked.js";
import type { HywayPageKept } from "./HywayPageKept.js";

/** The name a page reads what the last action reported by. */
const EVENTS = "events";

/** Every value the page file works out from what the page keeps and what the engine shows. */
const getRead = (page: HywayPage, { board, items }: HywayFile): HywayExpression[] => [
  ...getHeldExpressions([...board, ...items.flatMap(({ sentences }) => sentences)]),
  ...page.shows.map(({ source }) => source),
  ...(page.message === null ? [] : [page.message]),
  ...[...page.keys, page.overlay, page.guide].flatMap((guarded) => {
    const condition = guarded?.guard?.condition;
    return condition === undefined ? [] : [condition];
  }),
  ...(page.overlay?.rows ?? []).flatMap(({ text, detail }) =>
    detail === null ? [text] : [text, detail],
  ),
];

/**
 * What a page keeps beside its game, or null for one that keeps nothing. Throws a RangeError for
 * an answer to something the engine does not work out.
 */
export function getPageKept(
  page: HywayPage,
  file: HywayFile,
  engine: HywayEnginePlan,
): HywayPageKept | null {
  const isReading = getRead(page, file).flatMap(getReadNames).includes(EVENTS);
  const eventType = isReading ? (engine.reported?.phrase ?? "") : "";
  const answers = [...page.buttons, ...page.controls].flatMap(({ kept, action }) => {
    if (kept === null) return [];
    return [{ name: kept, type: typeNames.toOptional(getAsked(engine, action.phrase).type) }];
  });
  return eventType === "" && answers.length === 0 ? null : { eventType, answers };
}

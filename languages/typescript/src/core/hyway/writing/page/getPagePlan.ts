import type { HywayFile } from "../../HywayFile.js";
import type { HywayItem } from "../../HywayItem.js";
import { getEnginePlan } from "../engine/getEnginePlan.js";
import type { HywayEnginePlan } from "../engine/HywayEnginePlan.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import { itemKinds } from "../itemKinds.js";
import { getGameScope } from "../steps/getGameScope.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getPageKept } from "./getPageKept.js";
import type { HywayPageKept } from "./HywayPageKept.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import { refuseSharedIds } from "./refuseSharedIds.js";

const SNAPSHOT = "snapshot";
/** What the written code calls a snapshot together with what the page keeps. */
const KEPT_SNAPSHOT = "View";
const EVENTS = "events";
const EVENT = "@";

/** An item that says nothing but its `parts`. */
const getItem = (phrase: string, kind: string, parts: Partial<HywayItem>): HywayItem => ({
  phrase,
  kind,
  isPrivate: true,
  description: [],
  inputs: [],
  value: null,
  provides: null,
  providedAs: {},
  sentences: [],
  fields: [],
  rows: [],
  wraps: {},
  native: {},
  ...parts,
});

/** What a page reads of its game: what the engine shows and what the page keeps beside it. */
const getFields = ({ shows }: HywayEnginePlan, kept: HywayPageKept | null): HywayItem["fields"] => {
  const events =
    kept === null || kept.eventType === ""
      ? []
      : [{ name: EVENTS, type: typeNames.toList(kept.eventType) }];
  const read = [...shows, ...events, ...(kept?.answers ?? [])];
  return read.map(({ name, type }) => ({ name, type, keys: {}, fields: [] }));
};

/** Each word of the events a page reads as a type of its own, with what it carries as its fields. */
const getEventItems = (game: HywayGame, eventType: string): HywayItem[] =>
  (game.items.get(eventType)?.fields ?? []).map(({ name, fields }) =>
    getItem(typeNames.toEvent(eventType, name), EVENT, { fields }),
  );

/**
 * The scope of a page: its state is what the engine shows and what the page keeps, and there are
 * no options. The game's own functions and constants are left out, since a page has only a
 * snapshot to work with, and those the page file defines are there instead.
 */
const getPageScope = (
  game: HywayGame,
  { board: sentences, items, pictures }: HywayFile,
  { engine, kept }: Pick<HywayPagePlan, "engine" | "kept">,
): HywayScope => {
  const fields = getFields(engine, kept);
  const isUsable = ({ kind, wraps }: HywayItem): boolean =>
    Object.keys(wraps).length > 0 || !(itemKinds.isWritten(kind) || itemKinds.isConstant(kind));
  const own = new Set(items.map(({ phrase }) => phrase));
  // A name the game's layout gives is not that of an item of the page called the same.
  const names = Object.entries(game.names).filter(([phrase]) => !own.has(phrase));
  return {
    ...getGameScope(game),
    names: Object.fromEntries(kept === null ? names : [...names, [SNAPSHOT, KEPT_SNAPSHOT]]),
    item: getItem(itemKinds.board, itemKinds.board, { sentences }),
    state: getItem(SNAPSHOT, game.state.kind, { fields }),
    options: getItem(game.options.phrase, game.options.kind, {}),
    pictures: new Map(pictures.map((picture) => [picture.name, picture])),
    items: new Map([
      ...[...game.items].filter(([, item]) => isUsable(item)),
      ...getEventItems(game, kept?.eventType ?? "").map((item) => [item.phrase, item] as const),
      ...items.map((item) => [item.phrase, item] as const),
    ]),
  };
};

/**
 * The game's page, or null when none of its files has a `## Page`. Throws a RangeError for
 * whatever `getEnginePlan` throws one for, and for two parts of the page with one id.
 */
export function getPagePlan(game: HywayGame): HywayPagePlan | null {
  const file = game.topics.find((topic) => topic.page !== null);
  if (file === undefined) return null;
  const engine = getEnginePlan(game);
  const page = getFound(file.page, "the game's page");
  refuseSharedIds(page);
  const kept = getPageKept(page, file, engine);
  const scope = getPageScope(game, file, { engine, kept });
  return {
    game,
    file,
    page,
    engine,
    kept,
    scope,
    expressions: new TypeScriptExpressions(scope, SNAPSHOT, SNAPSHOT),
  };
}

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
import type { HywayPagePlan } from "./HywayPagePlan.js";

const SNAPSHOT = "snapshot";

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

/**
 * The scope of a page: its state is what the engine shows, and there are no options. The game's
 * own functions and constants are left out, since a page has only a snapshot to work with, and
 * those the page file defines are there instead.
 */
const getPageScope = (
  game: HywayGame,
  { shows }: HywayEnginePlan,
  { board: sentences, items }: HywayFile,
): HywayScope => {
  const isKept = ({ kind, wraps }: HywayItem): boolean =>
    Object.keys(wraps).length > 0 || !(itemKinds.isWritten(kind) || itemKinds.isConstant(kind));
  const fields = shows.map(({ name, type }) => ({ name, type, keys: {}, fields: [] }));
  const own = new Set(items.map(({ phrase }) => phrase));
  return {
    ...getGameScope(game),
    // A name the game's layout gives is not that of an item of the page called the same.
    names: Object.fromEntries(Object.entries(game.names).filter(([phrase]) => !own.has(phrase))),
    item: getItem(itemKinds.board, itemKinds.board, { sentences }),
    state: getItem(SNAPSHOT, game.state.kind, { fields }),
    options: getItem(game.options.phrase, game.options.kind, {}),
    items: new Map([
      ...[...game.items].filter(([, item]) => isKept(item)),
      ...items.map((item) => [item.phrase, item] as const),
    ]),
  };
};

/**
 * The game's page, or null when none of its files has a `## Page`. Throws a RangeError for
 * whatever `getEnginePlan` throws one for.
 */
export function getPagePlan(game: HywayGame): HywayPagePlan | null {
  const file = game.topics.find((topic) => topic.page !== null);
  if (file === undefined) return null;
  const engine = getEnginePlan(game);
  const scope = getPageScope(game, engine, file);
  return {
    game,
    file,
    page: getFound(file.page, "the game's page"),
    engine,
    scope,
    expressions: new TypeScriptExpressions(scope, SNAPSHOT, SNAPSHOT),
  };
}

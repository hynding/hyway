import type { HywayFile } from "../../HywayFile.js";
import type { HywayItem } from "../../HywayItem.js";
import { getHostInputs } from "../engine/getHostInputs.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import { isStateless } from "../isStateless.js";
import { itemKinds } from "../itemKinds.js";
import { getGameScope } from "../steps/getGameScope.js";
import { typeNames } from "../typeNames.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

type Beside = Pick<HywayPagePlan, "engine" | "kept" | "view">;

/** What a page's state is called, in the sentences and in the written code. */
const SNAPSHOT = "snapshot";
/** What the written code calls a snapshot together with what the page has beside it. */
const FULL_SNAPSHOT = "View";
const EVENTS = "events";
const DEALING = "dealing";
const EVENT = "@";
const TRANSITION = "#";
/** The kinds of what a page file defines for its state alone, which nothing calls by name. */
const STATE_KINDS: ReadonlySet<string> = new Set(["$", "*", "+"]);

/** An item that says nothing but its `parts`. */
const getItem = (phrase: string, kind: string, parts: Partial<HywayItem>): HywayItem => ({
  phrase,
  kind,
  isPrivate: true,
  description: [],
  inputs: [],
  value: null,
  made: null,
  provides: null,
  providedAs: {},
  sentences: [],
  fields: [],
  rows: [],
  wraps: {},
  native: {},
  ...parts,
});

const getEventType = ({ kept, view }: Pick<Beside, "kept" | "view">): string =>
  view?.eventType ?? kept?.eventType ?? "";

/** What a page reads of its game: what the engine shows and what the page has beside it. */
const getFields = ({ engine, kept, view }: Beside): HywayItem["fields"] => {
  const eventType = getEventType({ kept, view });
  const events = eventType === "" ? [] : [{ name: EVENTS, type: typeNames.toList(eventType) }];
  const own =
    view === null
      ? []
      : [{ name: DEALING, type: typeNames.yesOrNo }, ...view.options, ...view.fields];
  const read = [...engine.shows, ...events, ...(kept?.answers ?? []), ...own];
  return read.map(({ name, type }) => ({ name, type, keys: {}, fields: [] }));
};

/** Each word of the events a page reads as a type of its own, with what it carries as its fields. */
const getEventItems = (game: HywayGame, eventType: string): HywayItem[] =>
  (game.items.get(eventType)?.fields ?? []).map(({ name, fields }) =>
    getItem(typeNames.toEvent(eventType, name), EVENT, { fields }),
  );

/** What the engine does, as transitions of a page with a state of its own. */
const getDoneItems = ({ engine, view }: Beside): HywayItem[] =>
  view === null
    ? []
    : engine.does.map((done) =>
        getItem(done.name, TRANSITION, {
          inputs: getHostInputs(done),
          description: done.item.description,
        }),
      );

/**
 * Whether a page may name an item of its game: a type, a wrapping, a constant of the game file, or a
 * function for all to call that reads no state, since a page has only a snapshot to work with.
 */
const isUsable = (game: HywayGame, item: HywayItem): boolean => {
  if (Object.keys(item.wraps).length > 0) return true;
  if (itemKinds.isConstant(item.kind)) return game.file.items.includes(item);
  return !itemKinds.isWritten(item.kind) || (!item.isPrivate && isStateless(game, item));
};

/**
 * The scope of a page: its state is what the engine shows and what the page has beside it, and
 * there are no options. The items the page file defines are there in place of the game's own.
 */
export function getPageScope(
  game: HywayGame,
  { board: sentences, items, pictures }: HywayFile,
  beside: Beside,
): HywayScope {
  const called = items.filter(({ kind }) => !STATE_KINDS.has(kind));
  const own = new Set(called.map(({ phrase }) => phrase));
  // A name the game's layout gives is not that of an item of the page called the same.
  const names = Object.entries(game.names).filter(([phrase]) => !own.has(phrase));
  const isFull = beside.kept !== null || beside.view !== null;
  const added = [...getEventItems(game, getEventType(beside)), ...getDoneItems(beside), ...called];
  return {
    ...getGameScope(game),
    names: Object.fromEntries(isFull ? [...names, [SNAPSHOT, FULL_SNAPSHOT]] : names),
    item: getItem(itemKinds.board, itemKinds.board, { sentences }),
    state: getItem(SNAPSHOT, game.state.kind, { fields: getFields(beside) }),
    options: getItem(game.options.phrase, game.options.kind, {}),
    hasReadonlyLists: true,
    pictures: new Map(pictures.map((picture) => [picture.name, picture])),
    items: new Map([
      ...[...game.items].filter(([, item]) => isUsable(game, item)),
      ...added.map((item) => [item.phrase, item] as const),
    ]),
  };
}

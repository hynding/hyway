import { getHywayPlace } from "./formatting/getHywayPlace.js";
import { getParsedHyway } from "./getParsedHyway.js";
import type { HywayItem } from "./HywayItem.js";
import type { HywayProblem } from "./HywayProblem.js";
import type { HywaySources } from "./HywaySources.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";
import { getNamingWords } from "./reporting/getNamingWords.js";
import { getGame } from "./writing/getGame.js";
import type { HywayGame } from "./writing/HywayGame.js";
import { isUsableOnPage } from "./writing/page/isUsableOnPage.js";

/** What the kinds of item that a phrase alone stands for are called. */
const KIND_NAMES: ReadonlyMap<string, string> = new Map([
  ["=", "constant"],
  ["%", "function"],
  ["?", "predicate"],
]);

/** The items the sentences of a file may call: those of its game, or what a page has in their place. */
const getCallableItems = (
  game: HywayGame,
  { path, text }: HywayWrittenFile,
): ReadonlyMap<string, HywayItem> => {
  if (getHywayPlace(path) !== "page") return game.items;
  const usable = [...game.items.values()].filter((item) => isUsableOnPage(game, item));
  const items = [...usable, ...getParsedHyway(text).items];
  return new Map(items.map((item) => [item.phrase, item]));
};

const getFileWarnings = (game: HywayGame, file: HywayWrittenFile): HywayProblem[] => {
  const items = getCallableItems(game, file);
  return getNamingWords(file.text).flatMap(({ name, index }) => {
    const item = items.get(name);
    const kind = KIND_NAMES.get(item?.kind ?? "");
    // An item that takes inputs is called with them, which no name can be.
    if (item === undefined || kind === undefined || item.inputs.length > 0) return [];
    const message = `the name "${name}" hides the ${kind} "${name}" here: give it another name`;
    return [{ path: file.path, line: index + 1, message }];
  });
};

/**
 * What is allowed in the hyway `files` of a game and seldom meant, each at its line: a name given by
 * a `let`, an `each`, a search or a rule that hides a constant, function or predicate of the same
 * phrase. `sources` are those the game is written from. Throws what `getHywayGameFiles` throws
 * when the game cannot be put together.
 */
export function getHywayWarnings(
  files: readonly HywayWrittenFile[],
  sources: HywaySources,
): HywayProblem[] {
  const game = getGame(sources, "typescript");
  return files.flatMap((file) => getFileWarnings(game, file));
}

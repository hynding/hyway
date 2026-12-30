import { getHywayOutline } from "../getHywayOutline.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywayProblem } from "../HywayProblem.js";
import type { HywaySources } from "../HywaySources.js";
import type { HywayWrittenFile } from "../HywayWrittenFile.js";
import { getGame } from "../writing/getGame.js";
import { getItemCode } from "../writing/getItemCode.js";
import type { HywayGame } from "../writing/HywayGame.js";
import { itemKinds } from "../writing/itemKinds.js";
import { findQuotedLine } from "./findQuotedLine.js";
import { findThrownProblem } from "./findThrownProblem.js";

const LANGUAGES: readonly HywayLanguage[] = ["typescript", "rust"];

/** An item written as code, by its place: its file and the lines from its heading to the next one. */
interface PlacedItem {
  readonly path: string;
  readonly phrase: string;
  readonly start: number;
  readonly lines: readonly string[];
}

const getPlacedItems = ({ path, text }: HywayWrittenFile): PlacedItem[] => {
  const lines = text.split("\n");
  const outline = getHywayOutline(text);
  return outline.flatMap(({ phrase, kind, line }, index) => {
    if (!itemKinds.isWritten(kind)) return [];
    const end = (outline[index + 1]?.line ?? lines.length + 1) - 1;
    return [{ path, phrase, start: line, lines: lines.slice(line - 1, end) }];
  });
};

const findProblem = (game: HywayGame, item: PlacedItem): HywayProblem | null => {
  const error = findThrownProblem(() => getItemCode(game, item.phrase));
  if (error === null) return null;
  const { path, start, lines } = item;
  const index = findQuotedLine(error.message, lines) ?? 0;
  return { path, line: start + index, message: error.message };
};

/** The first problem of an item in any language: a second one is most often the first again. */
const getProblemsOf = (item: PlacedItem, games: readonly HywayGame[]): HywayProblem[] => {
  for (const game of games) {
    const problem = findProblem(game, item);
    if (problem !== null) return [problem];
  }
  return [];
};

/**
 * What keeps each item of the game's own `files` (its page's are written with the page) from
 * being written, one problem per item, at the line it is about. None when the game itself cannot
 * be put together.
 */
export function getItemProblems(
  files: readonly HywayWrittenFile[],
  sources: HywaySources,
): HywayProblem[] {
  if (findThrownProblem(() => getGame(sources, "typescript")) !== null) return [];
  const games = LANGUAGES.map((language) => getGame(sources, language));
  return files.flatMap(getPlacedItems).flatMap((item) => getProblemsOf(item, games));
}

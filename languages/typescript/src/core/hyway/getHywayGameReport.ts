import { getHywayGameFiles } from "./getHywayGameFiles.js";
import { getHywayPlace } from "./formatting/getHywayPlace.js";
import { getHywayWarnings } from "./getHywayWarnings.js";
import type { HywayGameReport } from "./HywayGameReport.js";
import type { HywayProblem } from "./HywayProblem.js";
import type { HywaySources } from "./HywaySources.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";
import { getItemProblems } from "./reporting/getItemProblems.js";
import { getPictureProblems } from "./reporting/getPictureProblems.js";
import { getPlacedProblem } from "./reporting/getPlacedProblem.js";
import { getReadingProblems } from "./reporting/getReadingProblems.js";
import { getStepProblems } from "./reporting/getStepProblems.js";
import { isHywayProblem } from "./reporting/isHywayProblem.js";

const GAME_FILE = "game.hyway";
const DRAWN: ReadonlySet<string> = new Set(["page", "pictures"]);

/** The problems of a game whose files can each be read, but which cannot be written: `error` says why. */
const getWritingProblems = (
  files: readonly HywayWrittenFile[],
  sources: HywaySources,
  error: Error,
): HywayProblem[] => {
  const own = files.filter(({ path }) => !DRAWN.has(getHywayPlace(path)));
  const problems = [
    ...getItemProblems(own, sources),
    ...getPictureProblems(files),
    ...getStepProblems(files.slice(1), sources),
  ];
  return problems.length > 0 ? problems : [getPlacedProblem(error.message, files)];
};

const getFailedReport = (problems: readonly HywayProblem[]): HywayGameReport => ({
  files: [],
  problems,
  warnings: [],
});

/**
 * The files that the hyway `files` of the game in `folder` (`games/snake`) write, as
 * `getHywayGameFiles` gives them, with what to warn about, or, when they cannot be written, every problem that can be
 * told apart, each at its line: the sentences no reader knows, then one for each item that
 * cannot be written, each picture that is shown and not drawn and each step of a scenario that has
 * no meaning, then whatever else stops the game. `library` is what the game may call,
 * with each language's map.
 */
export function getHywayGameReport(
  files: readonly HywayWrittenFile[],
  folder: string,
  library: Pick<HywaySources, "maps" | "wrappings">,
): HywayGameReport {
  const gamePath = `${folder}/hyway/${GAME_FILE}`;
  const game = files.find(({ path }) => path === gamePath);
  if (game === undefined) {
    return getFailedReport([{ path: gamePath, line: null, message: `no ${gamePath}` }]);
  }
  const unread = files.flatMap(getReadingProblems);
  if (unread.length > 0) return getFailedReport(unread);
  const topics = files.filter((file) => file !== game);
  const sources = { ...library, game: game.text, topics: topics.map(({ text }) => text) };
  try {
    const written = getHywayGameFiles(sources, folder);
    return { files: written, problems: [], warnings: getHywayWarnings(files, sources) };
  } catch (error) {
    if (!isHywayProblem(error)) throw error;
    return getFailedReport(getWritingProblems([game, ...topics], sources, error));
  }
}

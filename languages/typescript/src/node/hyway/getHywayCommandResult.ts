import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import { getHywaySettings } from "../../core/hyway/getHywaySettings.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";
import { findHywayRoot } from "./findHywayRoot.js";
import { getHywayCheckResult } from "./getHywayCheckResult.js";
import { getHywayFormatResult } from "./getHywayFormatResult.js";
import { getHywayGameResult } from "./getHywayGameResult.js";

const USAGE = [
  "usage: hyway build [--check] [game...]",
  "       hyway format [--check] [game...]",
  "       hyway check",
].join("\n");
const CHECK = "--check";
/** The commands that write files, or with `--check` say which ones differ. */
const WRITING: ReadonlySet<string> = new Set(["build", "format"]);
const GAMES = "games";
const WRAPPINGS = "languages/hyway";

const getFailure = (line: string): HywayCommandResult => ({ lines: [line], exitCode: 1 });

/** What `action` gives, or a failure saying what is wrong with `subject` when a hyway file or setting is. */
const getResultOf = async <Result>(
  subject: string,
  action: () => Result | Promise<Result>,
): Promise<Result | HywayCommandResult> => {
  try {
    return await action();
  } catch (error) {
    // Anything else is a fault in hyway itself, whose stack is worth seeing.
    if (!(error instanceof RangeError || error instanceof SyntaxError)) throw error;
    return getFailure(`${subject}: ${error.message}`);
  }
};

/** Every game of the project that has hyway files. */
const getGames = (root: string): string[] =>
  existsSync(join(root, GAMES))
    ? readdirSync(join(root, GAMES))
        .filter((name) => existsSync(join(root, GAMES, name, "hyway", "game.hyway")))
        .sort()
    : [];

/** What several runs say, one after the other; it fails when any of them did. */
const getJoinedResult = (results: readonly HywayCommandResult[]): HywayCommandResult => ({
  lines: results.flatMap(({ lines }) => lines),
  exitCode: results.some(({ exitCode }) => exitCode === 1) ? 1 : 0,
});

/** The hyway files of the games named, or every one of the project, its wrappings included. */
const getFormatResult = async (
  root: string,
  names: readonly string[],
  mode: "write" | "check",
): Promise<HywayCommandResult> => {
  const wrappings = existsSync(join(root, WRAPPINGS)) ? [WRAPPINGS] : [];
  const games = (names.length === 0 ? getGames(root) : names).map(
    (name) => `${GAMES}/${name}/hyway`,
  );
  const results: HywayCommandResult[] = [];
  for (const folder of names.length === 0 ? [...wrappings, ...games] : games) {
    results.push(await getResultOf(folder, () => getHywayFormatResult(folder, { root, mode })));
  }
  return getJoinedResult(results);
};

/** One game after another, so that no more formatters run at once than one game has files. */
const getBuildResult = async (
  root: string,
  names: readonly string[],
  mode: "write" | "check",
): Promise<HywayCommandResult> => {
  const settings = await getResultOf("hyway.yaml", () =>
    getHywaySettings(readFileSync(join(root, "hyway.yaml"), "utf8")),
  );
  if ("exitCode" in settings) return settings;
  const results: HywayCommandResult[] = [];
  for (const name of names.length === 0 ? getGames(root) : names) {
    const folder = `${GAMES}/${name}`;
    results.push(
      await getResultOf(folder, () => getHywayGameResult(folder, { root, settings, mode })),
    );
  }
  return getJoinedResult(results);
};

/**
 * Runs the hyway command in `folder` with the words that follow its name:
 * `build [--check] [game...]` writes the files that each game's hyway files say, or with
 * `--check` lists the ones that differ and fails, for the games named or for every game of
 * the project that has hyway files; `format [--check] [game...]` lays out the hyway files
 * themselves in the same way, the wrappings too when no game is named; `check` lists where the wrappings part ways with the
 * library exports they name. The project is the nearest folder with a `hyway.yaml`.
 */
export async function getHywayCommandResult(
  words: readonly string[],
  folder: string,
): Promise<HywayCommandResult> {
  const [command = "", ...rest] = words;
  const names = rest.filter((word) => word !== CHECK);
  const isWriting = WRITING.has(command) && !names.some((name) => name.startsWith("-"));
  const isCheck = command === "check" && rest.length === 0;
  if (!isWriting && !isCheck) return getFailure(USAGE);
  const root = findHywayRoot(folder);
  if (root === null) return getFailure("no hyway.yaml in this folder or one above it");
  if (isCheck) return getResultOf(WRAPPINGS, () => getHywayCheckResult(root));
  const getResult = command === "format" ? getFormatResult : getBuildResult;
  return getResult(root, names, rest.includes(CHECK) ? "check" : "write");
}

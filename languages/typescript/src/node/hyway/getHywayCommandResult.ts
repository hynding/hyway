import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import { getHywaySettings } from "../../core/hyway/getHywaySettings.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";
import { findHywayRoot } from "./findHywayRoot.js";
import { getHywayCheckResult } from "./getHywayCheckResult.js";
import { getHywayGameResult } from "./getHywayGameResult.js";

const USAGE = "usage: hyway build [--check] [game...]\n       hyway check";
const CHECK = "--check";
const GAMES = "games";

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
  return {
    lines: results.flatMap(({ lines }) => lines),
    exitCode: results.some(({ exitCode }) => exitCode === 1) ? 1 : 0,
  };
};

/**
 * Runs the hyway command in `folder` with the words that follow its name:
 * `build [--check] [game...]` writes the files that each game's hyway files say, or with
 * `--check` lists the ones that differ and fails, for the games named or for every game of
 * the project that has hyway files; `check` lists where the wrappings part ways with the
 * library exports they name. The project is the nearest folder with a `hyway.yaml`.
 */
export async function getHywayCommandResult(
  words: readonly string[],
  folder: string,
): Promise<HywayCommandResult> {
  const [command, ...rest] = words;
  const names = rest.filter((word) => word !== CHECK);
  const isBuild = command === "build" && !names.some((name) => name.startsWith("-"));
  const isCheck = command === "check" && rest.length === 0;
  if (!isBuild && !isCheck) return getFailure(USAGE);
  const root = findHywayRoot(folder);
  if (root === null) return getFailure("no hyway.yaml in this folder or one above it");
  if (isCheck) return getResultOf("languages/hyway", () => getHywayCheckResult(root));
  return getBuildResult(root, names, rest.includes(CHECK) ? "check" : "write");
}

import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { getFormattedHyway } from "../../core/hyway/getFormattedHyway.js";
import { getFormattedHywayGame } from "../../core/hyway/getFormattedHywayGame.js";
import type { HywayWrittenFile } from "../../core/hyway/HywayWrittenFile.js";
import { getHywayFileNames } from "./getHywayFileNames.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";

/** The project files are in: its folder, and whether to write files or only check them. */
interface HywayFormat {
  readonly root: string;
  readonly mode: "write" | "check";
}

const WRAPPINGS = "languages/hyway";

const readFiles = (root: string, folder: string): HywayWrittenFile[] =>
  getHywayFileNames(join(root, folder)).map((name) => {
    const path = `${folder}/${name}`;
    return { path, text: readFileSync(join(root, path), "utf8") };
  });

/** Wrappings are each read alone; the files of a game are read together. */
const getFormattedFiles = (
  files: readonly HywayWrittenFile[],
  root: string,
  folder: string,
): HywayWrittenFile[] =>
  folder === WRAPPINGS
    ? files.map(({ path, text }) => ({ path, text: getFormattedHyway(text, path) }))
    : getFormattedHywayGame(
        files,
        readFiles(root, WRAPPINGS).map(({ text }) => text),
      );

/**
 * Lays out every hyway file in `folder` (`games/snake/hyway`): writes each one that is not as
 * `hyway format` writes it, or in the `check` mode lists those files and fails when there are
 * any. Throws a RangeError when the folder is not there or a game's file cannot be read, and a
 * YamlError for fields that are not YAML.
 */
export function getHywayFormatResult(
  folder: string,
  { root, mode }: HywayFormat,
): HywayCommandResult {
  if (!existsSync(join(root, folder))) throw new RangeError("it is not there");
  const files = readFiles(root, folder);
  const texts = new Map(files.map(({ path, text }) => [path, text]));
  const changed = getFormattedFiles(files, root, folder).filter(
    ({ path, text }) => texts.get(path) !== text,
  );
  const count = `${folder}: ${changed.length} of ${files.length} files`;
  if (mode === "check") {
    const lines = changed.map(({ path }) => `${path} is not as hyway format writes it`);
    if (lines.length === 0) {
      return { lines: [`${folder}: ${files.length} files as formatted`], exitCode: 0 };
    }
    return { lines: [...lines, `${count} differ; run hyway format`], exitCode: 1 };
  }
  for (const { path, text } of changed) writeFileSync(join(root, path), text);
  return {
    lines: [...changed.map(({ path }) => `wrote ${path}`), `${count} written`],
    exitCode: 0,
  };
}

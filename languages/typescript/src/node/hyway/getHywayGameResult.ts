import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { getHywayGameFiles } from "../../core/hyway/getHywayGameFiles.js";
import type { HywaySettings } from "../../core/hyway/HywaySettings.js";
import type { HywayWrittenFile } from "../../core/hyway/HywayWrittenFile.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";
import { getLaidOutFile } from "./getLaidOutFile.js";
import { readHywaySources } from "./readHywaySources.js";

/** The project a game is in: its folder, its settings, and whether to write files or only check them. */
interface HywayBuild {
  readonly root: string;
  readonly settings: HywaySettings;
  readonly mode: "write" | "check";
}

const isAsWritten = (root: string, { path, text }: HywayWrittenFile): boolean => {
  const file = join(root, path);
  return existsSync(file) && readFileSync(file, "utf8") === text;
};

const writeFile = (root: string, { path, text }: HywayWrittenFile): void => {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

/**
 * Builds the game in `folder` (`games/snake`): writes each file that is not as its hyway files
 * say, or in the `check` mode lists those files and fails when there are any. Nothing is
 * written until every file has been laid out. Rejects with a RangeError for a game that is
 * not there, whatever its hyway files cannot be written for and a formatter that fails, and
 * with a YamlError for fields that are not YAML.
 */
export async function getHywayGameResult(
  folder: string,
  { root, settings, mode }: HywayBuild,
): Promise<HywayCommandResult> {
  const files = await Promise.all(
    getHywayGameFiles(readHywaySources(root, folder), folder).map((file) =>
      getLaidOutFile(file, settings, root),
    ),
  );
  const changed = files.filter((file) => !isAsWritten(root, file));
  const count = `${changed.length} of ${files.length} files`;
  if (mode === "write") {
    changed.forEach((file) => {
      writeFile(root, file);
    });
    const lines = changed.map(({ path }) => `wrote ${path}`);
    return { lines: [...lines, `${folder}: ${count} written`], exitCode: 0 };
  }
  if (changed.length === 0) {
    return { lines: [`${folder}: ${files.length} files as written`], exitCode: 0 };
  }
  const lines = changed.map(({ path }) => `${path} is not as ${folder}/hyway writes it`);
  return { lines: [...lines, `${folder}: ${count} differ; run hyway build`], exitCode: 1 };
}

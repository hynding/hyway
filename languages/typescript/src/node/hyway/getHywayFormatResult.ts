import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { getFormattedHyway } from "../../core/hyway/getFormattedHyway.js";
import { getHywayFileNames } from "./getHywayFileNames.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";

/** The project files are in: its folder, and whether to write files or only check them. */
interface HywayFormat {
  readonly root: string;
  readonly mode: "write" | "check";
}

/**
 * Lays out every hyway file in `folder` (`games/snake/hyway`): writes each one that is not as
 * `hyway format` writes it, or in the `check` mode lists those files and fails when there are
 * any. Throws a RangeError when the folder is not there.
 */
export function getHywayFormatResult(
  folder: string,
  { root, mode }: HywayFormat,
): HywayCommandResult {
  if (!existsSync(join(root, folder))) throw new RangeError("it is not there");
  const files = getHywayFileNames(join(root, folder)).map((name) => `${folder}/${name}`);
  const changed = files.flatMap((path) => {
    const text = readFileSync(join(root, path), "utf8");
    const formatted = getFormattedHyway(text, path);
    return formatted === text ? [] : [{ path, formatted }];
  });
  const count = `${folder}: ${changed.length} of ${files.length} files`;
  if (mode === "check") {
    const lines = changed.map(({ path }) => `${path} is not as hyway format writes it`);
    if (lines.length === 0) {
      return { lines: [`${folder}: ${files.length} files as formatted`], exitCode: 0 };
    }
    return { lines: [...lines, `${count} differ; run hyway format`], exitCode: 1 };
  }
  for (const { path, formatted } of changed) writeFileSync(join(root, path), formatted);
  return {
    lines: [...changed.map(({ path }) => `wrote ${path}`), `${count} written`],
    exitCode: 0,
  };
}

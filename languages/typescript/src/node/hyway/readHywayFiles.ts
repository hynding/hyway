import { readFileSync } from "fs";
import { join } from "path";
import type { HywayWrittenFile } from "../../core/hyway/HywayWrittenFile.js";
import { getHywayFileNames } from "./getHywayFileNames.js";

/**
 * The hyway files in `folder` (`games/snake/hyway`) of the project at `root`, at any depth, with
 * their paths from the root; none when the folder is not there.
 */
export function readHywayFiles(root: string, folder: string): HywayWrittenFile[] {
  return getHywayFileNames(join(root, folder)).map((name) => {
    const path = `${folder}/${name.replaceAll("\\", "/")}`;
    return { path, text: readFileSync(join(root, path), "utf8") };
  });
}

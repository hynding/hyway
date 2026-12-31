import type { HywayWrittenFile } from "hyway/core";
import { readHywayFiles } from "hyway/node";
import { getText } from "../project/getText.ts";
import type { ProjectPart } from "./ToolchainMessage.ts";

/** The hyway files in a folder of a project, as they are being written where that is not saved yet. */
export function readFiles(
  { root, unsaved }: Pick<ProjectPart, "root" | "unsaved">,
  folder: string,
): HywayWrittenFile[] {
  const written = new Map(unsaved.map(({ path, text }) => [path, text]));
  return readHywayFiles(root, folder).map(({ path, text }) => ({
    path,
    text: getText(written.get(path) ?? text),
  }));
}

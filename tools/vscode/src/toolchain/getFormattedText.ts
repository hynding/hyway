import { getFormattedHyway, getFormattedHywayGame } from "hyway/core";
import { readFiles } from "./readFiles.ts";
import type { ToolchainAnswers } from "./ToolchainMessage.ts";
import { WRAPPINGS } from "./WRAPPINGS.ts";

/** The file at `path` as `hyway format` writes it: a game's are read together, any other one alone. */
export function getFormattedText({ path, ...part }: ToolchainAnswers["format"]["asked"]): string {
  const { folder, unsaved } = part;
  const files = folder === null ? unsaved : readFiles(part, `${folder}/hyway`);
  const own = files.find((file) => file.path === path);
  if (own === undefined) throw new RangeError(`no ${path}`);
  if (folder === null) return getFormattedHyway(own.text, path);
  const wrappings = readFiles(part, WRAPPINGS).map(({ text }) => text);
  return getFormattedHywayGame(files, wrappings)[files.indexOf(own)]?.text ?? own.text;
}

import type { ToolchainAnswers } from "../toolchain/ToolchainMessage.ts";
import { getPlayableFiles } from "./getPlayableFiles.ts";
import { keepPlayableFiles } from "./keepPlayableFiles.ts";

/** Makes a game's written-out files ready to load under play/, beside the script that calls this. */
export async function makePlayable({
  folder,
  files,
}: ToolchainAnswers["makePlayable"]["asked"]): Promise<null> {
  const library = new URL("library/", import.meta.url).href;
  const play = new URL("play/", import.meta.url).href;
  await keepPlayableFiles(getPlayableFiles(files, folder, library), play);
  return null;
}

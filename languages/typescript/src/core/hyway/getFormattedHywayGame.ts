import { getHywayPlace } from "./formatting/getHywayPlace.js";
import { getHywayVocabulary } from "./formatting/getHywayVocabulary.js";
import { getShortenedHyway } from "./formatting/getShortenedHyway.js";
import { getFormattedHyway } from "./getFormattedHyway.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";

/**
 * The hyway files of one game as `hyway format` writes them, in their order: each as
 * `getFormattedHyway` does, and its logic and steps in the short forms that only the whole game
 * and the `wrappings` it may call can tell are safe. A page and a game's pictures are not
 * shortened. Throws a RangeError or a YamlError when a file cannot be read.
 */
export function getFormattedHywayGame(
  files: readonly HywayWrittenFile[],
  wrappings: readonly string[],
): HywayWrittenFile[] {
  const formatted = files.map(({ path, text }) => ({ path, text: getFormattedHyway(text, path) }));
  const isShortened = ({ path }: HywayWrittenFile): boolean =>
    !["page", "pictures"].includes(getHywayPlace(path));
  const vocabulary = getHywayVocabulary(
    formatted.filter(isShortened).map(({ text }) => text),
    wrappings.map((text) => getFormattedHyway(text, "")),
  );
  return formatted.map((file) =>
    isShortened(file) ? { ...file, text: getShortenedHyway(file.text, vocabulary) } : file,
  );
}

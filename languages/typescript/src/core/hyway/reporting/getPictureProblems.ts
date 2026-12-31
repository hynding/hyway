import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayProblem } from "../HywayProblem.js";
import type { HywayWrittenFile } from "../HywayWrittenFile.js";
import { getUnknownPictureMessages } from "../writing/page/getUnknownPictureMessages.js";
import { getPlacedProblem } from "./getPlacedProblem.js";

/** Each picture that a page among the game's `files` shows and none of them draws, at its line. */
export function getPictureProblems(files: readonly HywayWrittenFile[]): HywayProblem[] {
  const read = files.map((file) => ({ file, parsed: getParsedHyway(file.text) }));
  const topics = read.map(({ parsed }) => parsed);
  return read.flatMap(({ file, parsed }) =>
    getUnknownPictureMessages(parsed, topics).map((message) => getPlacedProblem(message, [file])),
  );
}

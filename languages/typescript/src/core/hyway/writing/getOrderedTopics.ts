import type { HywayFile } from "../HywayFile.js";
import { getFound } from "./getFound.js";
import type { HywayGame } from "./HywayGame.js";

/**
 * The game's topics in the order its layout lists them, then the ones it does not list, in
 * the order given. The files with the game's `## Page` and its pictures are none of them. A topic is listed by its
 * title without the game's: `movement` for `Snake movement`. Throws a RangeError for a listed
 * topic the game does not have.
 */
export function getOrderedTopics({ file, topics: files }: HywayGame): HywayFile[] {
  const topics = files.filter(({ page, artwork }) => page === null && artwork === null);
  const listed = file.topics.map((name) =>
    getFound(
      topics.find((topic) => topic.title === `${file.title} ${name}`),
      `the topic "${name}"`,
    ),
  );
  return [...new Set([...listed, ...topics])];
}

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getHywayOutline } from "hyway/core";

const WRAPPINGS = "languages/hyway";
const LANGUAGES = ["typescript", "rust"];

/** The hyway files under a folder of the repository at `root`, with their paths from it. */
const readHywayFiles = (root, folder) =>
  readdirSync(join(root, folder), { recursive: true, encoding: "utf8" })
    .map((name) => name.split("\\").join("/"))
    .filter((name) => name.endsWith(".hyway"))
    .sort()
    .map((name) => ({
      path: `${folder}/${name}`,
      text: readFileSync(join(root, folder, name), "utf8"),
    }));

const getTitle = (files) => {
  const game = files.find(({ path }) => path.endsWith("/game.hyway"));
  return getHywayOutline(game.text)[0].phrase;
};

const readGames = (root) =>
  readdirSync(join(root, "games"))
    .filter((name) => existsSync(join(root, "games", name, "hyway/game.hyway")))
    .map((name) => {
      const folder = `games/${name}`;
      const files = readHywayFiles(root, `${folder}/hyway`);
      return { folder, title: getTitle(files), files };
    })
    .sort((a, b) => a.title.localeCompare(b.title));

/** What the editor edits and what its games may call, as src/project/Project.ts describes it. */
export function getProject(root) {
  const readMap = (language) =>
    readFileSync(join(root, WRAPPINGS, "maps", `${language}.yaml`), "utf8");
  return {
    library: {
      maps: Object.fromEntries(LANGUAGES.map((language) => [language, readMap(language)])),
      wrappings: readHywayFiles(root, WRAPPINGS).map(({ text }) => text),
    },
    games: readGames(root),
  };
}

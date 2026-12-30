import type { HywayPlace } from "./HywayPlace.js";

const WRAPPINGS = "languages/hyway/";
const FILE_NAME = /[^/]*$/;

const PLACES: Readonly<Record<string, HywayPlace>> = {
  "game.hyway": "game",
  "page.hyway": "page",
  "pictures.hyway": "pictures",
};

/** What a hyway file is by its `path` from the project's root. */
export function getHywayPlace(path: string): HywayPlace {
  const name = FILE_NAME.exec(path)?.[0] ?? "";
  if (path.startsWith(WRAPPINGS)) return name === "index.hyway" ? "area" : "wrapping";
  return PLACES[name] ?? "topic";
}

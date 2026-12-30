import { readdirSync } from "node:fs";
import { join } from "node:path";

/** The parts of `hyway/web` whose modules a written-out page imports one by one. */
const WEB_FOLDERS = ["boards", "dom-helpers", "input", "pages"];
const OWN = ["assert", "cucumber", "runFeatures"];
const ENDING = ".js";

/**
 * What a game played in the editor may import, by name: `core` for `hyway/core`, `web/boards/...`
 * and so on, and what stands in for the test runner.
 */
export function getLibraryScripts(root) {
  const dist = join(root, "languages/typescript/dist");
  const webModules = WEB_FOLDERS.flatMap((folder) =>
    readdirSync(join(dist, "web", folder))
      .filter((name) => name.endsWith(ENDING))
      .map((name) => `web/${folder}/${name.slice(0, -ENDING.length)}`),
  );
  return {
    core: join(dist, "core/index.js"),
    web: join(dist, "web/index.js"),
    ...Object.fromEntries(webModules.map((name) => [name, join(dist, `${name}${ENDING}`)])),
    ...Object.fromEntries(
      OWN.map((name) => [name, join(root, "tools/editor/src/library", `${name}.ts`)]),
    ),
  };
}

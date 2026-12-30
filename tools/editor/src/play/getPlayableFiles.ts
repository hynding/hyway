import type { HywayWrittenFile } from "hyway/core";
import { transform } from "sucrase";

/** A file as the browser is to be given it, at its path from the project's root. */
export interface PlayableFile extends HywayWrittenFile {
  readonly type: string;
}

const SCRIPT = "text/javascript";
const TYPES: Readonly<Record<string, string>> = {
  ts: SCRIPT,
  css: "text/css",
  svg: "image/svg+xml",
  html: "text/html",
};
/** The renderer that games are played with here. */
const RENDERER = "dom-elements";
/** Only the TypeScript game runs here, so its page does not offer the Rust one. */
const HIDE_ENGINES = "\n.engine { display: none; }\n";
/** Tells the editor what goes wrong in the game, before anything of the game loads. */
const REPORT_ERRORS = `<script>
addEventListener("error", (event) => parent.postMessage({ gameError: event.message }, location.origin));
addEventListener("unhandledrejection", (event) => parent.postMessage({ gameError: String(event.reason) }, location.origin));
</script>`;

const getEnding = (path: string): string => path.slice(path.lastIndexOf(".") + 1);

/** A module of the game in JavaScript, with the libraries it imports at `library`. */
const getScript = (text: string, library: string): string =>
  transform(text, { transforms: ["typescript"], disableESTransforms: true })
    .code.replace(
      'import assert from "node:assert/strict"',
      `import { assert } from "${library}assert.js"`,
    )
    .replaceAll('from "@cucumber/cucumber"', `from "${library}cucumber.js"`)
    .replaceAll(/from "hyway\/([^"]+)"/g, `from "${library}$1.js"`);

const getText = ({ path, text }: HywayWrittenFile, library: string): string => {
  if (path.endsWith(".ts")) return getScript(text, library);
  if (path.endsWith(".css")) return `${text}${HIDE_ENGINES}`;
  return path.endsWith(".html") ? text.replace("<head>", `<head>${REPORT_ERRORS}`) : text;
};

/** What a worker loads to run the game's scenarios: its steps, then the runner, which answers. */
const getScenariosScript = (features: readonly HywayWrittenFile[], library: string): string =>
  `import "./typescript/tests/world.ts";
import "./typescript/tests/game-steps.ts";
import { runFeatures } from "${library}runFeatures.js";
postMessage(await runFeatures(${JSON.stringify(features)}));
`;

/**
 * A game's written-out files as a browser can load them, with the libraries they import at the
 * address `library`, and beside them `scenarios.js`, which runs its scenarios in a worker.
 */
export function getPlayableFiles(
  files: readonly HywayWrittenFile[],
  folder: string,
  library: string,
): PlayableFile[] {
  const features = files.filter(({ path }) => path.endsWith(".feature"));
  const playable = files.flatMap((file) => {
    const type = TYPES[getEnding(file.path)];
    return type === undefined ? [] : [{ path: file.path, type, text: getText(file, library) }];
  });
  return [
    ...playable,
    {
      path: `${folder}/ui/dist/${RENDERER}/typescript.js`,
      type: SCRIPT,
      text: `import "../../${RENDERER}/typescript.ts";\n`,
    },
    {
      path: `${folder}/scenarios.js`,
      type: SCRIPT,
      text: getScenariosScript(features, library),
    },
  ];
}

import { getHywayBindingsCode } from "./getHywayBindingsCode.js";
import { getHywayEngineCode } from "./getHywayEngineCode.js";
import { getHywayEngineTypesCode } from "./getHywayEngineTypesCode.js";
import { getHywayFeatureText } from "./getHywayFeatureText.js";
import { getHywayFileCode } from "./getHywayFileCode.js";
import { getHywayPageFiles } from "./getHywayPageFiles.js";
import { getHywayParsingCode } from "./getHywayParsingCode.js";
import { getHywayPictureFiles } from "./getHywayPictureFiles.js";
import { getHywayRunnerCode } from "./getHywayRunnerCode.js";
import { getHywayStepsCode } from "./getHywayStepsCode.js";
import { getHywayWorldCode } from "./getHywayWorldCode.js";
import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";
import { getGame } from "./writing/getGame.js";
import type { HywayGame } from "./writing/HywayGame.js";
import { getFeaturePath } from "./writing/steps/getFeaturePath.js";
import { getUnknownSteps } from "./writing/steps/getUnknownSteps.js";

const LANGUAGES: readonly HywayLanguage[] = ["typescript", "rust"];

/** A game's feature files, one per topic that has scenarios. */
const getFeatures = (sources: HywaySources, game: HywayGame): HywayWrittenFile[] =>
  game.topics.flatMap((topic, index) => {
    const text = sources.topics[index];
    if (text === undefined || topic.scenarios.length === 0) return [];
    return [{ path: getFeaturePath(game, topic), text: getHywayFeatureText(text, LANGUAGES) }];
  });

/** What lets a host drive the game in either language. */
const getAdapters = (sources: HywaySources): HywayWrittenFile[] => [
  { path: "rust/src/wasm.rs", text: getHywayBindingsCode(sources) },
  { path: "ui/engine.ts", text: getHywayEngineTypesCode(sources) },
  { path: "ui/engine-typescript.ts", text: getHywayEngineCode(sources, "typescript") },
  { path: "ui/engine-rust.ts", text: getHywayEngineCode(sources, "rust") },
];

/** What runs the game's scenarios in both languages. */
const getTests = (sources: HywaySources): HywayWrittenFile[] => [
  { path: "typescript/cucumber.yaml", text: getHywayRunnerCode(sources, "typescript") },
  { path: "typescript/tests/game-steps.ts", text: getHywayStepsCode(sources, "typescript") },
  { path: "typescript/tests/parsing.ts", text: getHywayParsingCode(sources, "typescript") },
  { path: "typescript/tests/world.ts", text: getHywayWorldCode(sources, "typescript") },
  { path: "rust/tests/cucumber/main.rs", text: getHywayRunnerCode(sources, "rust") },
  { path: "rust/tests/cucumber/steps/game.rs", text: getHywayStepsCode(sources, "rust") },
  { path: "rust/tests/cucumber/parsing.rs", text: getHywayParsingCode(sources, "rust") },
  { path: "rust/tests/cucumber/world.rs", text: getHywayWorldCode(sources, "rust") },
];

/**
 * Every file a game's hyway files write, in the order of their paths: its module in each
 * language, a feature file per topic that has scenarios, its adapters when it has an
 * `## Engine`, its page when a file has a `## Page`, the pictures a file draws, and its tests when
 * it has `## Steps`. `folder` is the game's own folder from the project's root (`games/snake`). Code is not laid out: its language's formatter does
 * that. Throws a RangeError for a step of a scenario that its `## Steps` gives no meaning, and for whatever the function that writes a file throws one for.
 */
export function getHywayGameFiles(sources: HywaySources, folder: string): HywayWrittenFile[] {
  const game = getGame(sources, "typescript");
  const own = [
    { path: "typescript/src/index.ts", text: getHywayFileCode(sources, "typescript") },
    { path: "rust/src/lib.rs", text: getHywayFileCode(sources, "rust") },
    ...(game.file.engine === null ? [] : getAdapters(sources)),
    ...getHywayPageFiles(sources, folder.slice(folder.lastIndexOf("/") + 1)),
    ...getHywayPictureFiles(sources),
    ...(game.file.steps.length === 0 ? [] : getTests(sources)),
  ].map(({ path, text }) => ({ path: `${folder}/${path}`, text }));
  const [unknown] = getUnknownSteps(game, game.topics);
  if (unknown !== undefined) throw new RangeError(unknown.message);
  return [...getFeatures(sources, game), ...own].sort((a, b) => (a.path < b.path ? -1 : 1));
}

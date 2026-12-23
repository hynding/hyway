import { getParsedHyway } from "./getParsedHyway.js";
import type { HywayLanguage } from "./HywayLanguage.js";

const INDENT = "    ";

const getIndented = (line: string): string => (line === "" ? "" : `${INDENT}${line}`);

/**
 * The feature file a hyway topic file writes: a tag per language, the title as the feature's
 * name, the description, then the file's scenario blocks as they stand.
 */
export function getHywayFeatureText(text: string, languages: readonly HywayLanguage[]): string {
  const file = getParsedHyway(text);
  const heading = [
    languages.map((language) => `@${language}`).join(" "),
    `Feature: ${file.title}`,
    ...file.description.map(getIndented),
  ].join("\n");
  const scenarios = file.scenarios.map((scenario) =>
    scenario.split("\n").map(getIndented).join("\n"),
  );
  return `${[heading, ...scenarios].join("\n\n")}\n`;
}

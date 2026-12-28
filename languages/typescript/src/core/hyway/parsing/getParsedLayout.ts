import type { JsonValue } from "../../data-formats/json/JsonValue.js";
import { getParsedYaml } from "../../data-formats/yaml/getParsedYaml.js";
import type { HywayFile } from "../HywayFile.js";

const TOPICS = "topics";
const SEPARATOR = /, */;

const getObjectEntries = (value: JsonValue | undefined): [string, JsonValue][] =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : [];

/** One key of each language's part of the layout: the names, the features or the types, by language. */
const getByLanguage = (
  layouts: readonly [string, JsonValue][],
  key: string,
): Record<string, Record<string, string>> =>
  Object.fromEntries(
    layouts.map(([language, layout]) => {
      const pairs = getObjectEntries(Object.fromEntries(getObjectEntries(layout))[key]);
      const spelled = pairs.flatMap(([phrase, name]) =>
        typeof name === "string" ? [[phrase, name]] : [],
      );
      return [language, Object.fromEntries(spelled)];
    }),
  );

/**
 * Reads a layout block: `topics`, the game's topics in the order its files are written in
 * (names parted by commas), and by language `names`, the phrases it spells its own way,
 * `features`, the modules it builds only with a feature, and `types`, what it keeps the
 * game's values of hyway's own types in.
 */
export function getParsedLayout(
  text: string,
): Pick<HywayFile, "topics" | "names" | "features" | "types"> {
  const entries = getObjectEntries(getParsedYaml(text));
  const topics = Object.fromEntries(entries)[TOPICS];
  const layouts = entries.filter(([key]) => key !== TOPICS);
  return {
    topics: typeof topics === "string" ? topics.split(SEPARATOR) : [],
    names: getByLanguage(layouts, "names"),
    features: getByLanguage(layouts, "features"),
    types: getByLanguage(layouts, "types"),
  };
}

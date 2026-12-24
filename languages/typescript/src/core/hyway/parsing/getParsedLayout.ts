import type { JsonValue } from "../../data-formats/json/JsonValue.js";
import { getParsedYaml } from "../../data-formats/yaml/getParsedYaml.js";

const getObjectEntries = (value: JsonValue | undefined): [string, JsonValue][] =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : [];

/**
 * Reads one key of a layout block, by language: under `names`, the phrases that language
 * spells its own way; under `features`, the modules it builds only with a feature.
 */
export function getParsedLayout(text: string, key: string): Record<string, Record<string, string>> {
  return Object.fromEntries(
    getObjectEntries(getParsedYaml(text)).map(([language, layout]) => {
      const pairs = getObjectEntries(Object.fromEntries(getObjectEntries(layout))[key]);
      const spelled = pairs.flatMap(([phrase, name]) =>
        typeof name === "string" ? [[phrase, name]] : [],
      );
      return [language, Object.fromEntries(spelled)];
    }),
  );
}

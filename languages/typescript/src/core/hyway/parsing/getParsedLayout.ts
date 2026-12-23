import type { JsonValue } from "../../data-formats/json/JsonValue.js";
import { getParsedYaml } from "../../data-formats/yaml/getParsedYaml.js";

const getObjectEntries = (value: JsonValue | undefined): [string, JsonValue][] =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : [];

/** Reads a layout block's `names`, by language: the phrases that language spells its own way. */
export function getParsedLayout(text: string): Record<string, Record<string, string>> {
  return Object.fromEntries(
    getObjectEntries(getParsedYaml(text)).map(([language, layout]) => {
      const names = getObjectEntries(Object.fromEntries(getObjectEntries(layout)).names);
      const spelled = names.flatMap(([phrase, name]) =>
        typeof name === "string" ? [[phrase, name]] : [],
      );
      return [language, Object.fromEntries(spelled)];
    }),
  );
}

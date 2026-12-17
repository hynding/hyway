import type { JsonValue } from "../json/JsonValue.js";
import { getYamlText } from "./getYamlText.js";
import type { YamlOptions } from "./YamlOptions.js";

/**
 * A YAML document for JSON text, laid out like js-yaml's `dump`.
 * Throws a SyntaxError for invalid JSON and a RangeError for an invalid option.
 */
export const getYamlFromJson = (json: string, options: YamlOptions = {}): string => {
  // JSON.parse is typed `any`, but the parser itself guarantees that text it accepts gives a JSON value.
  const value = JSON.parse(json) as JsonValue;
  return getYamlText(value, options);
};

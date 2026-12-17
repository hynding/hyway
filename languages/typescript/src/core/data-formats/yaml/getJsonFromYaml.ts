import { DEFAULT_JSON_INDENT, MAX_JSON_INDENT } from "../json/constants/index.js";
import type { JsonOptions } from "../json/JsonOptions.js";
import { getParsedYaml } from "./getParsedYaml.js";

/**
 * JSON text for a single YAML document. NaN and infinities become `null`, as in `JSON.stringify`.
 * Throws a YamlError for invalid YAML and a RangeError for an indent outside 0 to 10.
 */
export const getJsonFromYaml = (yaml: string, options: JsonOptions = {}): string => {
  const indent = options.indent ?? DEFAULT_JSON_INDENT;
  if (!Number.isInteger(indent) || indent < 0 || indent > MAX_JSON_INDENT) {
    throw new RangeError(`indent must be between 0 and ${MAX_JSON_INDENT}`);
  }
  return JSON.stringify(getParsedYaml(yaml), null, indent);
};

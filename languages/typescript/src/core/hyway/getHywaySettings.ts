import type { JsonValue } from "../data-formats/json/JsonValue.js";
import { getParsedYaml } from "../data-formats/yaml/getParsedYaml.js";
import type { HywaySettings } from "./HywaySettings.js";
import { isJsonMap } from "./isJsonMap.js";

/** The version of the format this library reads. */
const FORMAT_VERSION = 1;

const isTextMap = (value: JsonValue): value is Record<string, string> =>
  isJsonMap(value) && Object.values(value).every((entry) => typeof entry === "string");

/**
 * The settings a project's `hyway.yaml` holds. Throws a RangeError when they are for another
 * version of the format or `formatters` does not give a command by file ending, and a
 * YamlError when the text is not YAML.
 */
export function getHywaySettings(text: string): HywaySettings {
  const settings = getParsedYaml(text);
  const version = isJsonMap(settings) ? settings.hyway : undefined;
  if (!isJsonMap(settings) || version !== FORMAT_VERSION) {
    const found = JSON.stringify(version ?? null);
    throw new RangeError(`this hyway reads version ${FORMAT_VERSION} of the format, not ${found}`);
  }
  const formatters = settings.formatters ?? {};
  if (!isTextMap(formatters)) throw new RangeError("formatters is not a map of file endings");
  return { formatters };
}

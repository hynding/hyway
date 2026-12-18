import type { ReadonlyJsonValue } from "../json/ReadonlyJsonValue.js";
import {
  DEFAULT_YAML_INDENT,
  DEFAULT_YAML_LINE_WIDTH,
  UNLIMITED_YAML_LINE_WIDTH,
} from "./constants/index.js";
import { YamlWriter } from "./printing/YamlWriter.js";
import type { YamlOptions } from "./YamlOptions.js";

/**
 * A YAML document for `value` in block style, laid out like js-yaml's `dump`.
 * Throws a RangeError for an invalid option and a TypeError for a value JSON cannot hold.
 */
export const getYamlText = (value: ReadonlyJsonValue, options: YamlOptions = {}): string => {
  const indent = options.indent ?? DEFAULT_YAML_INDENT;
  const lineWidth = options.lineWidth ?? DEFAULT_YAML_LINE_WIDTH;
  if (!Number.isInteger(indent) || indent < 1) throw new RangeError("indent must be at least 1");
  if (!Number.isInteger(lineWidth) || (lineWidth < 1 && lineWidth !== UNLIMITED_YAML_LINE_WIDTH)) {
    throw new RangeError("line width must be at least 1, or -1 for no limit");
  }
  return new YamlWriter({ indent, lineWidth, sortKeys: options.sortKeys ?? false }).writeDocument(
    value,
  );
};

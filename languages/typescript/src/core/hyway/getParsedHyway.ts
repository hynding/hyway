import type { HywayFile } from "./HywayFile.js";
import { HywayReader } from "./parsing/HywayReader.js";

/**
 * A hyway file's title, description, items, scenarios and layout names. Reads what one
 * transition needs so far: fields, choice words, `Where`, `Providing`, `Wraps`, and the
 * sentences `give`, `add` and `set` with a trailing `when` or `unless`. Throws a RangeError
 * for a sentence it does not know yet, and a YamlError for fields that are not laid out as YAML.
 */
export function getParsedHyway(text: string): HywayFile {
  return new HywayReader(text).readFile();
}

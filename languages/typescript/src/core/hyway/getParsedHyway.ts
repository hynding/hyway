import type { HywayFile } from "./HywayFile.js";
import { HywayReader } from "./parsing/HywayReader.js";

/**
 * A hyway file's title, description, items, scenarios, steps, engine and layout names. Reads
 * what a game's `## Engine` says a host sets, shows and does, the
 * steps under `## Steps` with their lines (`let`, `set`, `do`, `each`, `expect`, `fill`,
 * `where ... written`, `native`), and fields, choice words, `Where`, `Providing`, `Wraps`, and the sentences `give`, `add`, `set`, `stop`, `let`,
 * `do` and `emit` with a trailing `when` or `unless`, and `when` blocks. A sentence it does
 * not know yet is read as `unknown`. Throws a YamlError for fields that are not laid out as YAML.
 */
export function getParsedHyway(text: string): HywayFile {
  return new HywayReader(text).readFile();
}

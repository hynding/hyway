import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getScope } from "./writing/getScope.js";
import { RustWriter } from "./writing/RustWriter.js";
import { TypeScriptWriter } from "./writing/TypeScriptWriter.js";

/**
 * The code of the item called `phrase`, written in `language` with its doc comment, as that
 * language's formatter would lay it out. Writes transitions that leave early with `give`
 * under a guard and then `add`, `set` and `give`. Throws a RangeError for an item, a name or
 * a wrapped export it cannot find, and for an item it cannot write yet.
 */
export function getHywayItemCode(
  sources: HywaySources,
  phrase: string,
  language: HywayLanguage,
): string {
  const scope = getScope(sources, phrase, language);
  return language === "rust"
    ? new RustWriter(scope).writeItem()
    : new TypeScriptWriter(scope).writeItem();
}

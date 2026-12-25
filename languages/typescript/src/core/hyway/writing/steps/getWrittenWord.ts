import type { HywayField } from "../../HywayField.js";

/** How a scenario writes a choice word: as its `written` key says (`"@"`), else as its name. */
export function getWrittenWord(word: HywayField): string {
  return word.keys.written ?? word.name;
}

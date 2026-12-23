import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedSentence } from "./getParsedSentence.js";

const INPUT = /^(?:Where|And) _([^_]+)_(?: is (.+))?$/;
const PROVIDING = /^Providing (.+)$/;
const THEN = /^Then /;
/** A `But refuses` line: read past for now, since no writer writes a refusal yet. */
const REFUSAL = "But ";
const TYPE_MARK = "*";

/** Reads an item's `Where`, `Providing` and `Then` lines; an input with no type takes its name's. */
export function getParsedLogic(
  lines: readonly string[],
): Pick<HywayItem, "inputs" | "provides" | "sentences"> {
  const inputs: { name: string; type: string }[] = [];
  const sentences: HywaySentence[] = [];
  let provides: string | null = null;
  for (const line of lines) {
    const input = sentences.length === 0 ? getCaptures(INPUT, line) : null;
    const providing = getCaptures(PROVIDING, line);
    if (input !== null) {
      const [name = "", type = ""] = input;
      inputs.push({ name, type: (type === "" ? name : type).replaceAll(TYPE_MARK, "") });
    } else if (providing !== null) {
      provides = (providing[0] ?? "").replaceAll(TYPE_MARK, "");
    } else if (!line.startsWith(REFUSAL)) {
      sentences.push(getParsedSentence(line.replace(THEN, "")));
    }
  }
  return { inputs, provides, sentences };
}

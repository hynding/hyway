import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getEventWord } from "./getEventWord.js";
import { getFound } from "./getFound.js";

type Emit = Extract<HywaySentence, { kind: "emit" }>;

/**
 * What the game's `events` say of the one an `emit` sentence reports, for a writer. Throws a
 * RangeError for an event they do not have, for a field it does not carry, and for one it carries
 * that the sentence leaves out.
 */
export function getEmittedWord(events: HywayItem, { event, pairs, text }: Emit): HywayField {
  const word = getEventWord(events, event);
  for (const pair of pairs) {
    getFound(
      word.fields.find(({ name }) => name === pair.name),
      `the field "${pair.name}" of the event "${event}"`,
    );
  }
  const left = word.fields.find(({ name }) => pairs.every((pair) => pair.name !== name));
  if (left === undefined) return word;
  throw new RangeError(`hyway cannot write "${text}": the event carries "${left.name}" too`);
}

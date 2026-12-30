import { MARKDOWN_CODE_INDENT } from "../../data-formats/markdown/constants/index.js";
import { getFormattedField } from "./getFormattedField.js";
import type { HywayLine } from "./HywayLine.js";
import { hywayKinds } from "./hywayKinds.js";

const INDENT = MARKDOWN_CODE_INDENT.length;

/** A choice word says what it means in any words, so one with no keys is kept. */
const getWord = (word: HywayLine): HywayLine =>
  word.inner.length > 0 || word.text.endsWith("}") ? getFormattedField(word, INDENT) : word;

/** The fields, events or choice words of an item of `kind`, in the layout each one's length calls for. */
export function getFormattedFields(lines: readonly HywayLine[], kind: string): HywayLine[] {
  if (kind === hywayKinds.choice) return lines.map(getWord);
  if (kind !== hywayKinds.events) return lines.map((line) => getFormattedField(line, INDENT));
  return lines.map(({ text, inner }) => ({
    text,
    inner: inner.map((line) => getFormattedField(line, INDENT + INDENT)),
  }));
}

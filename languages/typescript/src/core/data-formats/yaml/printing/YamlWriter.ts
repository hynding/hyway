// Block-style YAML output in the layout of js-yaml's `dump` (without anchors: a value that
// appears twice is written twice).
import type { ReadonlyJsonValue } from "../../json/ReadonlyJsonValue.js";
import { getNumberText } from "./getNumberText.js";
import { getScalarStyle } from "./getScalarStyle.js";
import { getScalarText } from "./getScalarText.js";
import type { ScalarLayout } from "./ScalarLayout.js";
import type { WriterOptions } from "./WriterOptions.js";

type ReadonlyJsonArray = Extract<ReadonlyJsonValue, readonly unknown[]>;
type ReadonlyJsonObject = Exclude<Extract<ReadonlyJsonValue, object>, ReadonlyJsonArray>;
type ReadonlyJsonCollection = ReadonlyJsonArray | ReadonlyJsonObject;
type Entry = readonly [key: string, value: ReadonlyJsonValue];
type Placement = "compact" | "own-line";
type Start = "same-line" | "new-line";

const MAX_KEY_LENGTH = 1024;
const MIN_COMPACT_INDENT = 2;

/** Writes one value as a YAML document. */
export class YamlWriter {
  private readonly options: WriterOptions;
  private readonly ancestors = new Set<ReadonlyJsonCollection>();
  /** Whether the last scalar written keeps trailing line breaks that the next document must not absorb. */
  private isOpenEnded = false;

  constructor(options: WriterOptions) {
    this.options = options;
  }

  /**
   * The YAML document for `value`, ending with a line break. Values from JavaScript callers are
   * checked as they are written, so a function, symbol or class instance throws a TypeError.
   */
  writeDocument(value: ReadonlyJsonValue | undefined): string {
    if (value === undefined) return "";
    const text = `${this.writeValue(value, 0, "compact")}\n`;
    return this.isOpenEnded ? `${text}...\n` : text;
  }

  private writeValue(value: ReadonlyJsonValue, level: number, placement: Placement): string {
    if (isJsonArray(value) || isJsonObject(value)) {
      return this.writeCollection(value, level, placement);
    }
    return this.writeScalar(value, level);
  }

  private writeCollection(
    value: ReadonlyJsonCollection,
    level: number,
    placement: Placement,
  ): string {
    const items = isJsonArray(value) ? value : this.getEntries(value);
    if (items.length === 0) {
      this.isOpenEnded = false;
      return isJsonArray(value) ? "[]" : "{}";
    }
    if (this.ancestors.has(value)) throw new TypeError("cannot dump a circular structure");
    this.ancestors.add(value);
    const start = this.getStart(level, placement);
    const body = isJsonArray(value)
      ? this.writeSequence(value, level, start)
      : this.writeMapping(this.getEntries(value), level, start);
    this.ancestors.delete(value);
    return this.getCompactShift(level, start) + body;
  }

  // With an indent of 1 a nested collection cannot share its parent's line.
  private getStart(level: number, placement: Placement): Start {
    const canShareLine = this.options.indent >= MIN_COMPACT_INDENT || level === 0;
    return placement === "compact" && canShareLine ? "same-line" : "new-line";
  }

  // A nested collection on its parent's line lines up with the parent's indentation.
  private getCompactShift(level: number, start: Start): string {
    if (start !== "same-line" || level === 0 || this.options.indent <= MIN_COMPACT_INDENT) {
      return "";
    }
    return " ".repeat(this.options.indent - MIN_COMPACT_INDENT);
  }

  // `undefined` values, which JavaScript callers can pass, are left out as in JSON.stringify.
  private getEntries(value: ReadonlyJsonObject): Entry[] {
    const allEntries: (readonly [string, ReadonlyJsonValue | undefined])[] = Object.entries(value);
    const entries = allEntries.filter((entry): entry is Entry => entry[1] !== undefined);
    return this.options.sortKeys
      ? entries.sort(([left], [right]) => (left < right ? -1 : Number(left > right)))
      : entries;
  }

  // A collection that starts on the same line continues the line of its `-` or key.
  private writeSequence(items: ReadonlyJsonArray, level: number, start: Start): string {
    let result = "";
    for (const item of items) {
      const text = this.writeValue(item ?? null, level + 1, "compact");
      if (start === "new-line" || result !== "") result += this.newLine(level);
      result += text === "" || text.startsWith("\n") ? "-" : "- ";
      result += text;
    }
    return result;
  }

  private writeMapping(entries: readonly Entry[], level: number, start: Start): string {
    let result = "";
    for (const [key, value] of entries) {
      if (start === "new-line" || result !== "") result += this.newLine(level);
      const keyText = this.writeKey(key, level + 1);
      const isExplicit = key.includes("\n") || isTooLongForKey(keyText);
      if (isExplicit) result += `? ${keyText}${this.newLine(level)}`;
      else result += keyText;
      const valueText = this.writeValue(value, level + 1, isExplicit ? "compact" : "own-line");
      result += valueText === "" || valueText.startsWith("\n") ? ":" : ": ";
      result += valueText;
    }
    return result;
  }

  private writeKey(key: string, level: number): string {
    this.isOpenEnded = false;
    return getScalarText({ ...this.getLayout(key, level), isKey: true });
  }

  private writeScalar(
    value: Exclude<ReadonlyJsonValue, ReadonlyJsonCollection>,
    level: number,
  ): string {
    this.isOpenEnded = false;
    if (value === null) return "null";
    if (typeof value === "boolean") return String(value);
    if (typeof value === "number") return getNumberText(value);
    if (typeof value !== "string") {
      throw new TypeError(
        `unacceptable kind of an object to dump ${Object.prototype.toString.call(value)}`,
      );
    }
    const layout = this.getLayout(value, level);
    const style = getScalarStyle(layout);
    this.isOpenEnded =
      (style === "literal" || style === "folded") && (value === "\n" || value.endsWith("\n\n"));
    return getScalarText(layout);
  }

  private getLayout(text: string, level: number): ScalarLayout {
    return {
      text,
      level,
      isKey: false,
      indent: this.options.indent,
      lineWidth: this.options.lineWidth,
    };
  }

  private newLine(level: number): string {
    return `\n${" ".repeat(this.options.indent * level)}`;
  }
}

function isJsonArray(value: ReadonlyJsonValue): value is ReadonlyJsonArray {
  return Array.isArray(value);
}

// Only plain objects are JSON objects; class instances such as Date are not.
function isJsonObject(value: ReadonlyJsonValue): value is ReadonlyJsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

// Keys longer than 1024 characters must be written as explicit `? key` entries.
function isTooLongForKey(keyText: string): boolean {
  return keyText.length > MAX_KEY_LENGTH && Array.from(keyText).length > MAX_KEY_LENGTH;
}

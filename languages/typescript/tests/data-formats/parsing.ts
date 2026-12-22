import type { JsonOptions } from "@/core/data-formats/json/JsonOptions";
import type { JsonValue } from "@/core/data-formats/json/JsonValue";
import type { ReadonlyJsonValue } from "@/core/data-formats/json/ReadonlyJsonValue";
import type { MarkdownBlock } from "@/core/data-formats/markdown/MarkdownBlock";
import type { YamlOptions } from "@/core/data-formats/yaml/YamlOptions";

/** A guard for one document shape: what the type guard scenarios expect. */
type ShapeGuard = (value: unknown) => value is unknown;

// An interface, as callers write them: it has no index signature, so it is not a JsonValue.
interface Named {
  name: string;
}

const isNameList = (value: unknown): value is Named[] =>
  Array.isArray(value) && value.every(isNamed);

function isNamed(value: unknown): value is Named {
  return (
    typeof value === "object" && value !== null && "name" in value && typeof value.name === "string"
  );
}

const SHAPES: Readonly<Record<string, ShapeGuard>> = { "a list of names": isNameList };

/** The type guard for a shape's canonical description, such as "a list of names". */
export function parseShape(description: string): ShapeGuard {
  const guard = SHAPES[description];
  if (guard === undefined) throw new Error(`unknown shape "${description}"`);
  return guard;
}

/** `value` with every array and object in it frozen, typed as only read. */
export function getFrozen(value: JsonValue): ReadonlyJsonValue {
  if (typeof value === "object" && value !== null) Object.values(value).forEach(getFrozen);
  return Object.freeze(value);
}

const NUMBERS: Readonly<Record<string, number>> = {
  infinity: Infinity,
  "-infinity": -Infinity,
  nan: NaN,
};

/** A number from its canonical word: "infinity", "-infinity", "nan" or digits. */
export function parseNumber(word: string): number {
  return NUMBERS[word] ?? Number(word);
}

/** Options for writing YAML from a two-column table of canonical option names. */
export function parseYamlOptions(rows: [string, string][]): YamlOptions {
  return rows.reduce<YamlOptions>((options, [name, value]) => {
    if (name === "indent") return { ...options, indent: Number(value) };
    if (name === "sort keys") return { ...options, sortKeys: value === "true" };
    if (name === "line width") return { ...options, lineWidth: Number(value) };
    throw new Error(`unknown yaml option "${name}"`);
  }, {});
}

/** What sets a Markdown block apart from others of its kind: "level 2", "indented", "fenced ``` yaml". */
function getBlockDetail(block: MarkdownBlock): string {
  if (block.kind === "heading") return `level ${block.level}`;
  if (block.kind === "paragraph") return "";
  if (block.fence === null) return "indented";
  return ["fenced", block.fence, ...(block.language === null ? [] : [block.language])].join(" ");
}

/** A Markdown block as a row of the scenarios' table: kind, line, detail, text. */
export function getBlockRow(block: MarkdownBlock): string[] {
  return [block.kind, String(block.line), getBlockDetail(block), block.text];
}

/** Options for writing JSON from a two-column table of canonical option names. */
export function parseJsonOptions(rows: [string, string][]): JsonOptions {
  return rows.reduce<JsonOptions>((options, [name, value]) => {
    if (name === "indent") return { ...options, indent: Number(value) };
    throw new Error(`unknown json option "${name}"`);
  }, {});
}

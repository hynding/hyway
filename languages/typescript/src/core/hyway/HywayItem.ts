import type { HywayExport } from "./HywayExport.js";
import type { HywayExpression } from "./HywayExpression.js";
import type { HywayField } from "./HywayField.js";
import type { HywaySentence } from "./HywaySentence.js";

/**
 * One item of a hyway file: a heading with a kind, and what its blocks say. `kind` is the
 * kind's symbol (`#`, `%`, `?`, `@`, `|`, `*`, `$`, `!`, `+`, `=`); `wraps` is keyed by language, and so
 * is `native`: the item as one language writes it by hand, line by line, where it has a
 * native block.
 */
export interface HywayItem {
  readonly phrase: string;
  readonly kind: string;
  readonly isPrivate: boolean;
  readonly description: readonly string[];
  readonly inputs: readonly { readonly name: string; readonly type: string }[];
  /** The number a constant (`=`) stands for, as its heading writes it; null for a shape, a table and any other item. */
  readonly value: string | null;
  /** The shape a constant holds, as its heading makes it; null for any other. */
  readonly made: HywayExpression | null;
  readonly provides: string | null;
  /** By language: the type it keeps what the item provides in, where `Providing` says one. */
  readonly providedAs: Readonly<Record<string, string>>;
  readonly sentences: readonly HywaySentence[];
  readonly fields: readonly HywayField[];
  /** The cells of each row of a constant's table, its header first; none for any other item. */
  readonly rows: readonly (readonly string[])[];
  readonly wraps: Readonly<Record<string, HywayExport>>;
  readonly native: Readonly<Record<string, readonly string[]>>;
}

import type { HywayField } from "../HywayField.js";
import type { HywaySignature } from "./HywaySignature.js";

/**
 * How one language declares what its library exports. The `find` functions read a file's
 * source with its comments taken out, and give null for a name declared as something else.
 */
export interface HywayDialect {
  /** What an input of the function is called, by its hyway name and type. */
  getInputName: (name: string, type: string) => string;
  /** A list of, or a perhaps missing, value of the type `text`. */
  getListType: (text: string) => string;
  getOptionalType: (text: string) => string;
  /** The type of a function handed in, asked about `taken` and giving `provides`. */
  getRuleType: (taken: readonly string[], provides: string) => string;
  /** One way of writing each input's type, for the several that callers need not tell apart. */
  getPlainInputType: (type: string) => string;
  /** A field of a shape as it is declared, whose type is `type`. */
  getFieldText: (name: string, type: string) => string;
  /** A word of a choice as it is declared. */
  getWordText: (word: HywayField) => string;
  findSignature: (source: string, name: string) => HywaySignature | null;
  findFields: (source: string, name: string) => string[] | null;
  findWords: (source: string, name: string) => string[] | null;
}

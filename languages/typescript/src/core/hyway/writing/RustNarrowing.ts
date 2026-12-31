import type { HywaySentence } from "../HywaySentence.js";
import { findNarrowedField } from "./findNarrowedField.js";
import { findNarrowedName } from "./findNarrowedName.js";
import { findReference } from "./findReference.js";
import { getFound } from "./getFound.js";
import { getLocalWords } from "./getLocalWords.js";
import type { RustExpressions } from "./RustExpressions.js";
import { typeNames } from "./typeNames.js";

const PASSED_ON = "return None;";

/**
 * Writes the sentences that leave a Rust method when something is nothing, after which a name
 * holds what is there: a name introduced before, or a field of the state, which gets a name.
 */
export class RustNarrowing {
  private readonly expressions: RustExpressions;
  /** The fields of the state that have a name in the block being written. */
  private fields: string[] = [];

  constructor(expressions: RustExpressions) {
    this.expressions = expressions;
  }

  /**
   * The name the sentence leaves holding what is there, which a field gets only where the rest of
   * its block reads it (`read`); null for any other sentence.
   */
  find(sentence: HywaySentence, read: readonly string[]): string | null {
    const { scope } = this.expressions;
    const field = findNarrowedField(scope, sentence);
    return field !== null && read.includes(field) ? field : findNarrowedName(scope, sentence);
  }

  /** What `write` gives, after which the fields named meanwhile are read from the state again. */
  withBlock<Written>(write: () => Written): Written {
    const outer = this.fields;
    this.fields = [];
    const written = write();
    for (const field of this.fields) {
      this.expressions.scope.locals.delete(field);
      this.expressions.numbers.locals.delete(field);
      this.expressions.ownership.lent.delete(field);
    }
    this.fields = outer;
    return written;
  }

  /** The name holding what is there from here on, and what is done first when nothing is. */
  getLines(narrowed: string, inner: readonly string[], indent: string): string[] {
    const { type, isLent } = this.getNarrowed(narrowed);
    const value = this.expressions.getPath(narrowed);
    const name = getLocalWords(narrowed, type).replaceAll(" ", "_");
    // Nothing given for nothing is what `?` says, which Clippy asks for.
    const isPassedOn = inner.length === 1 && inner[0]?.trim() === PASSED_ON;
    if (isPassedOn) return [`${indent}let ${name} = ${value}${isLent ? ".as_ref()" : ""}?;`];
    return [
      `${indent}let Some(${name}) = ${isLent ? "&" : ""}${value} else {`,
      ...inner,
      `${indent}};`,
    ];
  }

  /** Takes the name as one that holds what is there, from here on. */
  keep(narrowed: string): void {
    const { numbers, ownership, scope } = this.expressions;
    const { type, isField, isLent } = this.getNarrowed(narrowed);
    if (isField) this.fields.push(narrowed);
    numbers.locals.set(narrowed, numbers.getNatural({ kind: "name", name: narrowed }));
    if (isLent) ownership.lent.add(narrowed);
    scope.locals.set(narrowed, typeNames.getPresent(type));
  }

  /** The type of a narrowed name, whether it is a field, and one that is only borrowed. */
  private getNarrowed(name: string): { type: string; isField: boolean; isLent: boolean } {
    const { ownership, scope } = this.expressions;
    const { owner, type } = getFound(findReference(scope, name), `the name "${name}"`);
    const isField = owner === "state";
    return { type, isField, isLent: isField && !ownership.isCopied(type) };
  }
}

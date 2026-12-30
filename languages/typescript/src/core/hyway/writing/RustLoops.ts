import type { HywaySentence } from "../HywaySentence.js";
import { findPairedItem } from "./findPairedItem.js";
import { getFound } from "./getFound.js";
import { isNameRead } from "./isNameRead.js";
import type { RustExpressions } from "./RustExpressions.js";

type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

/** What a loop needs of the writer of the sentences inside it. */
interface Writer {
  readonly getBlockLines: (sentences: readonly HywaySentence[], depth: number) => string[];
  readonly getDeclaration: (sentence: Sentence<"let">) => string;
}

const INDENT = "    ";
/** What stands for an item or a number a loop goes through but never reads. */
const UNREAD = "_";

/** Writes `each` blocks as Rust `for` loops. */
export class RustLoops {
  private readonly expressions: RustExpressions;
  private readonly writer: Writer;

  constructor(expressions: RustExpressions, writer: Writer) {
    this.expressions = expressions;
    this.writer = writer;
  }

  /** A block run once per item of a list or whole number of a run, whose name holds it meanwhile. */
  getLines(each: Sentence<"each">, depth: number): string[] {
    const paired = findPairedItem(this.expressions.scope, each);
    const [head, inner] =
      paired === null ? this.getPlain(each, depth) : this.getPaired(each, paired, depth);
    const indent = INDENT.repeat(depth);
    return [`${indent}for ${head} {`, ...inner, `${indent}}`];
  }

  private getPlain(
    { name, list, sentences }: Sentence<"each">,
    depth: number,
  ): [head: string, inner: string[]] {
    const { lists, ownership } = this.expressions;
    const [path, inner] = lists.withItem({ name, list, isLent: true }, () =>
      this.writer.getBlockLines(sentences, depth + 1),
    );
    const item = isNameRead(sentences, name) ? path : UNREAD;
    if (list.kind === "range") {
      const [from, to] = [list.from, list.to].map((end) => this.expressions.getValue(end, ""));
      return [`${item} in ${from ?? ""}..${to ?? ""}`, inner];
    }
    const items = ownership.getBorrowed(this.expressions.getValue(list, ""), list);
    return [`${lists.isCopied(list) ? "&" : ""}${item} in ${items}`, inner];
  }

  /** A block run once per place of a list, with the item there, which its first sentence names. */
  private getPaired(
    { name, list, sentences }: Sentence<"each">,
    paired: Sentence<"let">,
    depth: number,
  ): [head: string, inner: string[]] {
    const { lists, ownership } = this.expressions;
    const rest = sentences.slice(1);
    const taken = paired.value.kind === "call" ? paired.value.inputs[0] : undefined;
    const items = getFound(taken, `the list of "${paired.text}"`);
    const [place, inner] = lists.withItem({ name, list, isLent: true }, () => {
      this.writer.getDeclaration(paired);
      return this.writer.getBlockLines(rest, depth + 1);
    });
    const item = `${ownership.lent.has(paired.name) ? "" : "&"}${this.expressions.getPath(paired.name)}`;
    const code = this.expressions.getValue(items, "");
    return isNameRead(rest, name)
      ? [`(${place}, ${item}) in ${code}.iter().enumerate()`, inner]
      : [`${item} in ${ownership.getBorrowed(code, items)}`, inner];
  }
}

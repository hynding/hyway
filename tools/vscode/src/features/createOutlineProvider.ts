import { getHywayOutline, type HywayHeading } from "hyway/core";
import { DocumentSymbol, type DocumentSymbolProvider, Range, SymbolKind } from "vscode";
import { getText } from "../project/getText.ts";

/** What a heading's kind is shown as; a title and a section have none. */
const KINDS: Readonly<Record<string, SymbolKind>> = {
  "%": SymbolKind.Function,
  "?": SymbolKind.Boolean,
  "#": SymbolKind.Method,
  "+": SymbolKind.Constructor,
  "@": SymbolKind.Struct,
  "|": SymbolKind.Enum,
  $: SymbolKind.Variable,
  "!": SymbolKind.Event,
  "=": SymbolKind.Constant,
  "*": SymbolKind.Property,
  "&": SymbolKind.File,
};

const getSymbol = ({ phrase, kind, line }: HywayHeading, end: number): DocumentSymbol => {
  const range = new Range(line - 1, 0, end, 0);
  const heading = new Range(line - 1, 0, line - 1, 0);
  return new DocumentSymbol(phrase, "", KINDS[kind] ?? SymbolKind.Namespace, range, heading);
};

/** Lists a file's headings, each item under the title. */
export const createOutlineProvider = (): DocumentSymbolProvider => ({
  provideDocumentSymbols(document) {
    const headings = getHywayOutline(getText(document.getText()));
    const getEnd = (index: number, level: number): number => {
      const next = headings.slice(index + 1).find((heading) => heading.level <= level);
      return next === undefined ? document.lineCount : next.line - 1;
    };
    const symbols: DocumentSymbol[] = [];
    headings.forEach((heading, index) => {
      const symbol = getSymbol(heading, getEnd(index, heading.level));
      const title = symbols.at(-1);
      if (heading.level === 1 || title === undefined) symbols.push(symbol);
      else title.children.push(symbol);
    });
    return symbols;
  },
});

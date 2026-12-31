import { getHywaySuggestions, type HywaySuggestion } from "hyway/core";
import {
  CompletionItem,
  CompletionItemKind,
  type CompletionItemProvider,
  CompletionList,
  Range,
  SnippetString,
} from "vscode";
import { findHywayDocument } from "../project/findHywayDocument.ts";
import { getText } from "../project/getText.ts";
import type { ProblemReports } from "./ProblemReports.ts";

const KINDS: Readonly<Record<HywaySuggestion["kind"], CompletionItemKind>> = {
  type: CompletionItemKind.Class,
  item: CompletionItemKind.Function,
  transition: CompletionItemKind.Method,
  event: CompletionItemKind.Event,
  field: CompletionItemKind.Field,
  "choice word": CompletionItemKind.EnumMember,
  picture: CompletionItemKind.File,
  step: CompletionItemKind.Snippet,
  word: CompletionItemKind.Keyword,
  name: CompletionItemKind.Variable,
};
const NAME_MARK = /_([a-z][a-z0-9 ]*)_/;
/** Wide enough to sort any number of suggestions by their place in the list. */
const PLACE_DIGITS = 6;

/**
 * The text to write, whose names stand to be filled in one after another. A new name keeps its
 * marks, and what stands for one in a step does not.
 */
const getSnippet = ({ text, kind }: HywaySuggestion): SnippetString => {
  const mark = kind === "step" ? "" : "_";
  const snippet = new SnippetString();
  text.split(NAME_MARK).forEach((part, index) => {
    if (index % 2 === 0) snippet.appendText(part);
    else snippet.appendText(mark).appendPlaceholder(part).appendText(mark);
  });
  return snippet;
};

const getItem = (suggestion: HywaySuggestion, range: Range, place: number): CompletionItem => {
  const { text, kind, about } = suggestion;
  const item = new CompletionItem({ label: text.trim(), description: kind }, KINDS[kind]);
  item.insertText = getSnippet(suggestion);
  item.filterText = text;
  item.sortText = String(place).padStart(PLACE_DIGITS, "0");
  item.range = range;
  if (about !== "") item.detail = about;
  return item;
};

/** Offers what the toolchain says fits where a hyway file is being written. */
export const createCompletionProvider = (reports: ProblemReports): CompletionItemProvider => ({
  async provideCompletionItems(document, position) {
    const place = findHywayDocument(document.uri.fsPath);
    const before = getText(document.getText(new Range(0, 0, position.line, position.character)));
    const glossary = place === null ? [] : await reports.getGlossary(place);
    const { length, suggestions } = getHywaySuggestions(before, glossary);
    const range = new Range(position.translate(0, -length), position);
    const items = suggestions.map((suggestion, index) => getItem(suggestion, range, index));
    // Phrases hold spaces, so what is offered is asked for again with every letter.
    return new CompletionList(items, true);
  },
});

import type { Completion, CompletionContext, CompletionResult } from "@codemirror/autocomplete";
import { getHywaySuggestions, type HywaySuggestion } from "hyway/core";

const NAME_MARK = /_([a-z][a-z0-9 ]*)_/;

/** Writes the suggestion, and selects the first name in it that stands to be filled in. */
const getCompletion = ({ text, kind, about }: HywaySuggestion): Completion => ({
  label: text.trim(),
  type: kind.replace(" ", "-"),
  detail: kind,
  ...(about === "" ? {} : { info: about }),
  apply: (view, ...[, from, to]) => {
    const blank = NAME_MARK.exec(text);
    const start = from + (blank === null ? text.length : blank.index + 1);
    const end = start + (blank?.[1]?.length ?? 0);
    view.dispatch({
      changes: { from, to, insert: text },
      selection: { anchor: start, head: end },
      userEvent: "input.complete",
    });
  },
});

/** What CodeMirror offers where a hyway file is being written: what the toolchain says fits there. */
export function getCompletions(
  { state, pos, explicit }: CompletionContext,
  glossary: readonly HywaySuggestion[],
): CompletionResult | null {
  const { length, suggestions } = getHywaySuggestions(state.sliceDoc(0, pos), glossary);
  const isAsked = explicit || length > 0 || /(?:do|emit|draw) $/.test(state.sliceDoc(0, pos));
  if (suggestions.length === 0 || !isAsked) return null;
  return { from: pos - length, options: suggestions.map(getCompletion), filter: false };
}

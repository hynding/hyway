import { type Extension, RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  type EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import type { Highlighter } from "../highlighting/loadHighlighter.ts";

/** Marks what is on screen with the classes of what its words are. */
const getMarks = (view: EditorView, highlighter: Highlighter): DecorationSet => {
  const { doc } = view.state;
  const lines = highlighter.getHywayLines(doc.toString().split("\n"));
  const marks = new RangeSetBuilder<Decoration>();
  const first = doc.lineAt(view.viewport.from).number;
  const last = doc.lineAt(view.viewport.to).number;
  for (let number = first; number <= last; number += 1) {
    let place = doc.line(number).from;
    for (const { text, kind } of lines[number - 1] ?? []) {
      const end = place + text.length;
      if (kind !== null) marks.add(place, end, Decoration.mark({ class: `code-${kind}` }));
      place = end;
    }
  }
  return marks.finish();
};

/** Colours a hyway file as the site does. */
export const getColours = (highlighter: Highlighter): Extension =>
  ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = getMarks(view, highlighter);
      }

      update({ view, docChanged, viewportChanged }: ViewUpdate): void {
        if (docChanged || viewportChanged) this.decorations = getMarks(view, highlighter);
      }
    },
    { decorations: ({ decorations }) => decorations },
  );

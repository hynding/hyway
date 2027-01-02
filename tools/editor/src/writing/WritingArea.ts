import { autocompletion, completionKeymap } from "@codemirror/autocomplete";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentLess,
  indentMore,
} from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { type Diagnostic, lintGutter, setDiagnostics } from "@codemirror/lint";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import { EditorState, type Extension } from "@codemirror/state";
import {
  type Command,
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import type { HywayProblem, HywaySuggestion } from "hyway/core";
import type { Highlighter } from "../highlighting/loadHighlighter.ts";
import type { Findings } from "../toolchain/Findings.ts";
import { getColours } from "./getColours.ts";
import { getCompletions } from "./getCompletions.ts";

const INDENT = "    ";

/** Indents what is selected, or writes spaces up to the next level: hyway files hold no tabs. */
const indent: Command = (view) => {
  const { state } = view;
  const { from, to } = state.selection.main;
  if (from !== to) return indentMore(view);
  const column = from - state.doc.lineAt(from).from;
  view.dispatch(state.replaceSelection(INDENT.slice(column % INDENT.length)));
  return true;
};

interface WritingOptions {
  readonly highlighter: Highlighter;
  readonly getGlossary: () => readonly HywaySuggestion[];
  /** Hears of each change, with the whole text. */
  readonly hearChange: (text: string) => void;
}

/** Where one hyway file at a time is written. Each file keeps its own undo steps while the page is open. */
export class WritingArea {
  private readonly view: EditorView;
  private readonly extensions: Extension;
  private readonly states = new Map<string, EditorState>();
  private path = "";

  constructor(parent: HTMLElement, { highlighter, getGlossary, hearChange }: WritingOptions) {
    this.extensions = [
      lineNumbers(),
      lintGutter(),
      history(),
      drawSelection(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      highlightSelectionMatches(),
      indentUnit.of(INDENT),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": "hyway file" }),
      autocompletion({ override: [(context) => getCompletions(context, getGlossary())] }),
      // Escape, then Tab, leaves the text by keyboard: CodeMirror gives Tab back after an Escape.
      keymap.of([
        ...completionKeymap,
        { key: "Tab", run: indent, shift: indentLess },
        ...historyKeymap,
        ...searchKeymap,
        ...defaultKeymap,
      ]),
      getColours(highlighter),
      EditorView.updateListener.of(({ docChanged, state }) => {
        if (docChanged) hearChange(state.doc.toString());
      }),
    ];
    this.view = new EditorView({ parent });
  }

  open(path: string, text: string): void {
    if (this.path !== "") this.states.set(this.path, this.view.state);
    const kept = this.states.get(path);
    const isKept = kept?.doc.toString() === text;
    this.path = path;
    this.view.setState(
      kept !== undefined && isKept
        ? kept
        : EditorState.create({ doc: text, extensions: this.extensions }),
    );
  }

  /** Puts another text in the open file, as one step that can be undone. */
  rewrite(text: string): void {
    const { doc } = this.view.state;
    if (doc.toString() === text) return;
    this.view.dispatch({ changes: { from: 0, to: doc.length, insert: text } });
  }

  /** Marks the lines of the open file that there is something to say of. */
  showProblems({ problems, warnings }: Findings): void {
    const getOwn = (found: readonly HywayProblem[]): HywayProblem[] =>
      found.filter(({ path }) => path === this.path);
    const marks = [
      ...getOwn(problems).map((problem) => this.getMark(problem, "error")),
      ...getOwn(warnings).map((warning) => this.getMark(warning, "warning")),
    ];
    this.view.dispatch(setDiagnostics(this.view.state, marks));
  }

  private getMark({ line, message }: HywayProblem, severity: Diagnostic["severity"]): Diagnostic {
    const { doc } = this.view.state;
    const { from, to, text } = doc.line(Math.min(line ?? 1, doc.lines));
    return { from: from + text.length - text.trimStart().length, to, severity, message };
  }

  /** Puts the caret at a 1-based line, and the line in the middle of the view. */
  goTo(line: number): void {
    const { doc } = this.view.state;
    const { from } = doc.line(Math.min(line, doc.lines));
    this.view.dispatch({
      selection: { anchor: from },
      effects: EditorView.scrollIntoView(from, { y: "center" }),
    });
    this.view.focus();
  }
}

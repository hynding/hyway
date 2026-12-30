import { buildElement } from "hyway/web/dom-helpers/buildElement";
import type { CodePart } from "../highlighting/loadHighlighter.ts";

const LINE = "span.editor-line";
const CHANGED_LINE = "span.editor-line.editor-line--changed";

const createLine = (parts: readonly CodePart[], selector: string): HTMLElement => {
  const line = buildElement(selector);
  for (const { text, kind } of parts) {
    if (kind === null) {
      line.append(text);
    } else {
      const word = buildElement(`span.code-${kind}`);
      word.textContent = text;
      line.append(word);
    }
  }
  line.append("\n");
  return line;
};

/** Shows coloured lines in `code`, those that changed marked, the first of them in view. */
export function showCode(
  code: HTMLElement,
  lines: readonly (readonly CodePart[])[],
  changedLines: readonly number[],
): void {
  const changed = new Set(changedLines);
  const elements = lines.map((parts, index) =>
    createLine(parts, changed.has(index) ? CHANGED_LINE : LINE),
  );
  const holder = buildElement("code");
  holder.append(...elements);
  code.replaceChildren(holder);
  const first = elements[changedLines[0] ?? 0];
  // The box scrolls, not the page, which would take the reader's own place away.
  code.scrollTop =
    changedLines.length === 0 || first === undefined
      ? 0
      : first.offsetTop - code.offsetTop - code.clientHeight / 2;
}

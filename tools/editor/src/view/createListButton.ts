import { buildElement } from "hyway/web/dom-helpers/buildElement";

interface ListButton {
  readonly text: string;
  /** What stands beside the text, such as "changed"; nothing when it is "". */
  readonly mark: string;
  readonly press: () => void;
}

/** An item of a list that is a button. */
export function createListButton({ text, mark, press }: ListButton): HTMLElement {
  const button = buildElement("button.editor-item");
  button.setAttribute("type", "button");
  button.textContent = text;
  if (mark !== "") {
    const note = buildElement("span.editor-mark");
    note.textContent = mark;
    button.append(" ", note);
  }
  button.addEventListener("click", press);
  const item = buildElement("li");
  item.append(button);
  return item;
}

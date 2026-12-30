import { buildElement } from "hyway/web/dom-helpers/buildElement";
import type { DraftState, Drafts } from "../project/Drafts.ts";
import { getGitHubAddress } from "../project/getGitHubAddress.ts";
import type { Parts } from "./getParts.ts";

const MARKS: Readonly<Record<DraftState, string>> = {
  same: "",
  changed: "changed",
  new: "new",
  outdated: "changed here and in the project",
};

const createButton = (text: string, press: () => void): HTMLElement => {
  const button = buildElement("button.button.button--ghost");
  button.setAttribute("type", "button");
  button.textContent = text;
  button.addEventListener("click", press);
  return button;
};

const createLink = (text: string, address: string): HTMLAnchorElement => {
  const link = document.createElement("a");
  link.className = "button button--ghost";
  link.textContent = text;
  link.href = address;
  return link;
};

const createDownload = (path: string, text: string): HTMLElement => {
  const link = createLink("Download", `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`);
  link.download = path.slice(path.lastIndexOf("/") + 1);
  return link;
};

const createGitHubLink = (path: string, text: string, state: DraftState): HTMLElement => {
  const address = getGitHubAddress(path, text, state === "new" ? "new" : "changed");
  const link = createLink("Open on GitHub", address);
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
};

const createChange = (path: string, drafts: Drafts, undo: (path: string) => void): HTMLElement => {
  const text = drafts.getText(path);
  const state = drafts.getState(path);
  const name = buildElement("code");
  name.textContent = path;
  const mark = buildElement("span.editor-mark");
  mark.textContent = MARKS[state];
  const copy = createButton("Copy", () => {
    void navigator.clipboard.writeText(text).then(
      () => {
        copy.textContent = "Copied";
      },
      () => {
        copy.textContent = "The browser did not allow it";
      },
    );
  });
  const actions = buildElement("span.editor-actions");
  actions.append(
    copy,
    createGitHubLink(path, text, state),
    createDownload(path, text),
    createButton("Undo", () => {
      undo(path);
    }),
  );
  const item = buildElement("li");
  item.append(name, mark, actions);
  return item;
};

/** Lists what was changed, each file with what can be done with it. */
export function showChanges(parts: Parts, drafts: Drafts, undo: (path: string) => void): void {
  const paths = drafts.getChangedPaths();
  parts.changesCount.textContent = String(paths.length);
  const items = paths.map((path) => createChange(path, drafts, undo));
  if (items.length === 0) {
    const none = buildElement("li");
    none.textContent = "Nothing is changed.";
    items.push(none);
  }
  parts.changesList.replaceChildren(...items);
}

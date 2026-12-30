import { cpSync } from "node:fs";
import { join } from "node:path";
import { distDir, exists, read, repoRoot, url } from "./util.mjs";

const EDITOR_DIST = join(repoRoot, "tools/editor/dist");
const PAGE = join(EDITOR_DIST, "page.html");
/** What only the editor's own index.html, for local use, needs. */
const LOCAL_FILES = ["index.html", "page.html", "site.css"];

/** Where the editor opens a hyway file, by its path from the repository's root. */
export const editorUrl = (repoPath) => `${url("editor/")}#${repoPath}`;

/** The editor's page, once `npm run build` in tools/editor has built it. */
export function editorPage() {
  const isBuilt = exists(PAGE);
  return {
    title: "Editor",
    description: "Edit the hyway files of a game and see the code they write.",
    active: "editor",
    width: "full",
    head: isBuilt
      ? `<link rel="stylesheet" href="${url("editor/editor.css")}">
<script type="module" src="${url("editor/main.js")}"></script>`
      : "",
    body: isBuilt
      ? read(PAGE)
      : `<h1>Editor</h1><p>The editor has not been built in this deployment. See <code>tools/editor/README.md</code>.</p>`,
  };
}

/** Copies the editor's scripts, styles and the project it edits beside its page. */
export function publishEditor() {
  if (!exists(PAGE)) return;
  cpSync(EDITOR_DIST, join(distDir, "editor"), {
    recursive: true,
    filter: (source) => !LOCAL_FILES.some((name) => source === join(EDITOR_DIST, name)),
  });
}

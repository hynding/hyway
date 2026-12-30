import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { editorUrl } from "./editor.mjs";
import { highlight } from "./highlight.mjs";
import { esc, read, repoRel, repoRoot, slug, sourceUrl, walk } from "./util.mjs";

const MAIN_FILES = ["game.hyway", "index.ts", "lib.rs"];

const lineCount = (text) => text.trimEnd().split("\n").length;

/** The topics of a game written in hyway, in the order its layout gives. */
const getTopics = (gameFile) =>
  (read(gameFile).match(/^ {4}topics: (.+)$/m)?.[1] ?? "")
    .split(",")
    .map((topic) => topic.trim().replaceAll(" ", "-"));

/** Where a file goes in its tab: the main file first, then topics in the layout's order, then by name. */
function getRank(path, topics) {
  if (MAIN_FILES.includes(basename(path))) return -1;
  const topic = topics.indexOf(basename(path, ".hyway"));
  return topic === -1 ? topics.length : topic;
}

/** The files in `folders` that end in one of `extensions`, folder by folder, main file first. */
function collectFiles(folders, { extensions, language, topics = [] }) {
  return folders.flatMap(({ folder, accepts = () => true }) =>
    walk(folder, (path) => extensions.some((end) => path.endsWith(end)) && accepts(path))
      .sort((a, b) => getRank(a, topics) - getRank(b, topics))
      .map((path) => {
        const text = read(path);
        return { path: repoRel(path), text, language, lines: lineCount(text) };
      }),
  );
}

/** The code tabs of a game: its hyway files if it has any, each language's files and its scenarios. */
export function collectGameCode(id) {
  const game = join(repoRoot, "games", id);
  const features = join(repoRoot, "features/games", id);
  const hyway = join(game, "hyway");
  const isWrittenOut = (path) => /\/ui\/(engine[^/]*|page)\.ts$/.test(path);
  const gameFile = join(hyway, "game.hyway");
  const topics = existsSync(gameFile) ? getTopics(gameFile) : [];
  const typescript = [
    { folder: join(game, "typescript/src") },
    { folder: join(game, "ui"), accepts: isWrittenOut },
    { folder: join(game, "typescript/tests") },
  ];
  const rust = [{ folder: join(game, "rust/src") }, { folder: join(game, "rust/tests") }];
  return [
    {
      id: "hyway",
      label: "hyway",
      files: collectFiles([{ folder: hyway }], {
        extensions: [".hyway"],
        language: "hyway",
        topics,
      }),
    },
    {
      id: "typescript",
      label: "TypeScript",
      files: collectFiles(typescript, { extensions: [".ts"], language: "typescript" }),
    },
    {
      id: "rust",
      label: "Rust",
      files: collectFiles(rust, { extensions: [".rs"], language: "rust" }),
    },
    {
      id: "scenarios",
      label: "Scenarios",
      files: collectFiles([{ folder: features }], {
        extensions: [".feature"],
        language: "gherkin",
      }),
    },
  ].filter((tab) => tab.files.length);
}

const totalLines = (files) => files.reduce((total, file) => total + file.lines, 0);

const countOf = (files) =>
  `${files.length} ${files.length === 1 ? "file" : "files"}, ${totalLines(files)} lines`;

/** One sentence on where a tab's code comes from. */
function getSummary(tab, { name, isHyway }) {
  const count = countOf(tab.files);
  if (tab.id === "hyway")
    return `${name} as it is written by hand: ${count}. The code in the other tabs is written out from it.`;
  return isHyway ? `Written out from the hyway files: ${count}.` : `Written by hand: ${count}.`;
}

/** What tells a file apart in its tab: its path without the folders every file of the game shares. */
const getFileLabel = (path) =>
  path
    .replace(/^(games|features\/games)\/[^/]+\//, "")
    .replace(/^(hyway|typescript|rust|ui)\//, "")
    .replace(/^src\//, "")
    .replace(/^tests\/cucumber\//, "tests/");

/** A way to change a hyway file in the browser. */
const editLink = ({ path, language }) =>
  language === "hyway" ? ` · <a href="${editorUrl(path)}">Edit</a>` : "";

function fileView(tab, file, isFirst) {
  const id = `${tab.id}-${slug(getFileLabel(file.path))}`;
  const label = getFileLabel(file.path);
  return {
    button: `<button class="file-button" type="button" data-file="${id}" aria-pressed="${isFirst}">${esc(label)}</button>`,
    view: `<section class="code-file" id="${id}" data-file-view aria-label="${esc(label)}"${isFirst ? "" : " hidden"}>
<header class="code-file__header"><a href="${sourceUrl(file.path)}">${esc(file.path)}</a><span>${file.lines} lines${editLink(file)}</span></header>
<pre tabindex="0"><code>${highlight(file.text, file.language)}</code></pre>
</section>`,
  };
}

/** The inside of a code tab: where the code comes from, a button per file and the files. */
export function codePanel(tab, game) {
  const files = tab.files.map((file, index) => fileView(tab, file, index === 0));
  return `<p>${esc(getSummary(tab, game))}</p>
<div class="file-buttons" role="group" aria-label="Choose a ${esc(tab.label)} file">
${files.map(({ button }) => button).join("\n")}
</div>
${files.map(({ view }) => view).join("\n")}`;
}

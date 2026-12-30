import { getPictureUrl } from "../getPictureUrl.js";
import { getControlId } from "./getControlId.js";
import { getEscapedHtml } from "./getEscapedHtml.js";
import { getGuideHtml } from "./getGuideHtml.js";
import { getSettingsHtml } from "./getSettingsHtml.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { PAGE_BOARDS } from "./PAGE_BOARDS.js";

/** The values beside the board, each under its label, then the buttons with pictures. */
const getHeaderLines = ({ page }: HywayPagePlan): string[] => [
  `<h1>${getEscapedHtml(page.title)}</h1>`,
  ...page.shows.map(
    ({ label }) =>
      `<div class="score">${getEscapedHtml(label)} <b id="${getControlId(label)}">0</b></div>`,
  ),
  ...page.buttons.map(({ name }) => {
    const id = getControlId(name);
    const label = getEscapedHtml(name.charAt(0).toUpperCase() + name.slice(1));
    const icon = `<img id="${id}-icon" src="${getPictureUrl(`icon ${name}`)}" alt="" />`;
    return `<button id="${id}" aria-label="${label}">${icon}</button>`;
  }),
];

/** What may cover the board, with the parts any row of its table has. */
const getOverlayLines = (plan: HywayPagePlan): string[] => {
  const { overlay } = plan.page;
  if (overlay === null) return [];
  const { rows } = overlay;
  return [
    '<div id="overlay" class="overlay" hidden>',
    ...(rows.some(({ picture }) => picture !== "") ? ['<img id="overlay-icon" alt="" />'] : []),
    '<p id="overlay-text"></p>',
    ...getGuideHtml(plan),
    ...(rows.some(({ detail }) => detail !== null) ? ['<small id="overlay-detail"></small>'] : []),
    ...(rows.some(({ button }) => button !== null)
      ? ['<button id="overlay-button"></button>']
      : []),
    "</div>",
  ];
};

/** Whether the page answers in a line under the board, which a page with a message has. */
const isAnsweringBelow = ({ page }: HywayPagePlan): boolean =>
  page.message !== null || page.controls.some(({ answer }) => answer !== null);

/** Where the answers to what the buttons ask are shown; none for a page that asks nothing. */
const getAnswerLines = (plan: HywayPagePlan): string[] =>
  !isAnsweringBelow(plan) && plan.page.buttons.some(({ answer }) => answer !== null)
    ? ['<span id="answer" class="answer" aria-live="polite"></span>']
    : [];

/** What stands under the board: the line that says how the game stands, buttons and settings. */
const getLowerLines = (plan: HywayPagePlan): string[] => {
  const { controls, help } = plan.page;
  const buttons = controls.map(
    ({ name }) =>
      `<button id="${getControlId(name)}" type="button">${getEscapedHtml(name)}</button>`,
  );
  return [
    ...(isAnsweringBelow(plan) ? ['<p id="answer" class="message" role="status"></p>'] : []),
    ...(buttons.length === 0
      ? []
      : ['<nav class="controls" aria-label="Controls">', ...buttons, "</nav>"]),
    ...getSettingsHtml(plan),
    ...(help === "" ? [] : [`<p class="help">${getEscapedHtml(help)}</p>`]),
  ];
};

/**
 * A game's page as HTML: its title and values, its buttons and their answers, the board, what may
 * cover it, and under it how the game stands, more buttons, the settings and the line of help.
 */
export function getPageHtml(plan: HywayPagePlan, board: (typeof PAGE_BOARDS)[number]): string {
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${getEscapedHtml(plan.page.title)} · ${board.title}</title>`,
    '<link rel="stylesheet" href="../styles.css" />',
    "</head>",
    "<body>",
    '<main class="game">',
    "<header>",
    ...getHeaderLines(plan),
    "</header>",
    '<p class="engine">',
    '<a href="?engine=typescript">TypeScript</a> · <a href="?engine=rust">Rust (WebAssembly)</a>',
    ...getAnswerLines(plan),
    "</p>",
    '<div id="stage" class="stage">',
    `<${board.tag} id="board" class="board"></${board.tag}>`,
    ...getOverlayLines(plan),
    "</div>",
    ...getLowerLines(plan),
    "</main>",
    '<script type="module">',
    'const engine = new URLSearchParams(location.search).get("engine") === "rust" ? "rust" : "typescript";',
    `import(\`../dist/${board.folder}/\${engine}.js\`);`,
    "</script>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

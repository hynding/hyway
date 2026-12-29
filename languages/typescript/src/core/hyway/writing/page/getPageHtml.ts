import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import { getPictureUrl } from "../getPictureUrl.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";
import type { PAGE_BOARDS } from "./PAGE_BOARDS.js";

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const getEscaped = (text: string): string =>
  text.replace(/[&<>"]/g, (character) => ENTITIES[character] ?? character);

/** The values beside the board, each under its label, then the buttons. */
const getHeaderLines = ({ page }: HywayPagePlan): string[] => [
  `<h1>${getEscaped(page.title)}</h1>`,
  ...page.shows.map(
    ({ label }) =>
      `<div class="score">${getEscaped(label)} <b id="${toHyphenated(label)}">0</b></div>`,
  ),
  ...page.buttons.map(({ name }) => {
    const id = toHyphenated(name);
    const label = getEscaped(name.charAt(0).toUpperCase() + name.slice(1));
    const icon = `<img id="${id}-icon" src="${getPictureUrl(`icon ${name}`)}" alt="" />`;
    return `<button id="${id}" aria-label="${label}">${icon}</button>`;
  }),
];

/** What may cover the board, with a button where any row of its table has one. */
const getOverlayLines = ({ page: { overlay } }: HywayPagePlan): string[] => {
  if (overlay === null) return [];
  const hasButton = overlay.rows.some(({ button }) => button !== null);
  return [
    '<div id="overlay" class="overlay" hidden>',
    '<img id="overlay-icon" alt="" />',
    '<p id="overlay-text"></p>',
    ...(hasButton ? ['<button id="overlay-button"></button>'] : []),
    "</div>",
  ];
};

/** Where the answers to what the buttons ask are shown; none for a page that asks nothing. */
const getAnswerLines = ({ page }: HywayPagePlan): string[] =>
  page.buttons.some(({ answer }) => answer !== null)
    ? ['<span id="answer" class="answer" aria-live="polite"></span>']
    : [];

/**
 * A game's page as HTML: its title and values, its buttons and their answers, the board, what may
 * cover it and the line of help under it.
 */
export function getPageHtml(plan: HywayPagePlan, board: (typeof PAGE_BOARDS)[number]): string {
  const { page } = plan;
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${getEscaped(page.title)} · ${board.title}</title>`,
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
    '<div class="stage">',
    `<${board.tag} id="board" class="board"></${board.tag}>`,
    ...getOverlayLines(plan),
    "</div>",
    ...(page.help === "" ? [] : [`<p class="help">${getEscaped(page.help)}</p>`]),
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

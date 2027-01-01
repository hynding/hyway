// Builds the static site into site/dist. Usage: npm run build (GitHub Pages, base /hyway/)
// or npm run build:local (base /, for `npm run preview`). `--base <path>` or BASE=<path> sets any base.
import { cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { collectDocs, docPage, docsIndexPage } from "./lib/docs.mjs";
import { collectFeatures, featureStats, featuresPage } from "./lib/features.mjs";
import { collectGames, gamePage, gamesIndexPage, publishGames } from "./lib/games.mjs";
import { badge, page } from "./lib/layout.mjs";
import {
  collectRustApi,
  collectTypeScriptApi,
  languagesIndexPage,
  parityMatrix,
  readCargo,
  readTypeScriptReadme,
  rustPage,
  typescriptPage,
} from "./lib/languages.mjs";
import { toolPage, publishTool } from "./lib/tool-pages.mjs";
import { TOOLS } from "./lib/TOOLS.mjs";
import { distDir, esc, siteRoot, url, write } from "./lib/util.mjs";

rmSync(distDir, { recursive: true, force: true });
cpSync(join(siteRoot, "assets"), join(distDir, "assets"), { recursive: true });
cpSync(join(siteRoot, "assets/favicon.svg"), join(distDir, "favicon.svg"));
write(".nojekyll", "");

console.log("Running cucumber features…");
const features = collectFeatures();
const stats = featureStats(features);

console.log("Generating API docs…");
const tsModules = collectTypeScriptApi();
const rustModules = collectRustApi();
const parity = parityMatrix(tsModules, rustModules);

const games = collectGames();
const docs = collectDocs();

const emit = (path, spec) => write(path, page(spec));
emit("features/index.html", featuresPage(features));
emit("languages/index.html", languagesIndexPage({ tsModules, rustModules, parity }));
emit(
  "languages/typescript/index.html",
  typescriptPage({ modules: tsModules, readme: readTypeScriptReadme() }),
);
emit("languages/rust/index.html", rustPage({ modules: rustModules, cargo: readCargo() }));
emit("games/index.html", gamesIndexPage(games));
for (const game of games) emit(`games/${game.id}/index.html`, gamePage(game));
publishGames(games);
for (const tool of TOOLS) {
  emit(`${tool.id}/index.html`, toolPage(tool));
  publishTool(tool);
}
emit("docs/index.html", docsIndexPage(docs));
for (const doc of docs) emit(`docs/${doc.id}/index.html`, docPage(doc));

const tsCount = tsModules.reduce((n, m) => n + m.items.length, 0);
const rustCount = rustModules.reduce((n, m) => n + m.items.length, 0);
const sections = [
  [
    "features/",
    "Features",
    `${stats.scenarios} cucumber scenarios across ${stats.features} features, run live at build time.`,
    badge(`${stats.passed} passing`, "success"),
  ],
  [
    "languages/",
    "Languages",
    "TypeScript and Rust APIs with a parity matrix of shared primitives.",
    badge(`${tsCount} TS exports`, "accent") + badge(`${rustCount} Rust items`, "accent"),
  ],
  [
    "games/",
    "Games",
    "2048 and Snake: one logic layer per language, many renderers.",
    badge(`${games.length} games`),
  ],
  ...TOOLS.map((tool) => [
    `${tool.id}/`,
    tool.title,
    tool.description,
    badge(tool.badge, "accent"),
  ]),
  ["docs/", "Docs", "The repository's Markdown, rendered.", badge(`${docs.length} documents`)],
];
emit("index.html", {
  title: "hyway",
  description:
    "An intentionally dependency-free monorepo of common functionality: features, games and languages.",
  body: `
<section class="hero" aria-labelledby="hero-title">
  <p class="eyebrow" style="color:rgb(255 255 255 / .8)">Dependency-free monorepo</p>
  <h1 id="hero-title">Common functionality, written once, proven twice.</h1>
  <p class="lead">hyway collects utilities I reuse across projects — as a TypeScript package and a Rust crate — specified in Gherkin and demonstrated by playable games.</p>
  <div class="page-header__actions"><a class="button" href="${url("features/")}">See the features</a><a class="button button--ghost" href="${url("games/")}">Play the games</a></div>
</section>
<dl class="stats" aria-label="Project at a glance">
  <div class="stat"><dt>Features</dt><dd>${stats.features}</dd></div>
  <div class="stat"><dt>Scenarios</dt><dd>${stats.scenarios}</dd></div>
  <div class="stat"><dt>TypeScript exports</dt><dd>${tsCount}</dd></div>
  <div class="stat"><dt>Rust items</dt><dd>${rustCount}</dd></div>
  <div class="stat"><dt>Games</dt><dd>${games.length}</dd></div>
</dl>
<ul class="grid">
${sections.map(([href, title, text, meta]) => `  <li><a class="card" href="${url(href)}"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="card__meta">${meta}</div></a></li>`).join("\n")}
</ul>`,
});
write(
  "404.html",
  page({
    title: "Not found",
    body: `<h1>Page not found</h1><p><a href="${url()}">Back to the home page</a></p>`,
  }),
);

console.log(`Site built: ${distDir}`);

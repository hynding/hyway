import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { codePanel, collectGameCode } from "./game-code.mjs";
import { badge, breadcrumbs, pageHeader } from "./layout.mjs";
import { tabs } from "./tabs.mjs";
import { distDir, esc, inlineCode, read, repoRoot, treeUrl, url, walk } from "./util.mjs";

const GAMES_DIR = join(repoRoot, "games");
const GAME_NAMES = {
  2048: "2048",
  snake: "Snake",
  runner: "Runner",
  "match-tile-group": "Match tile group",
  "ice-slide": "Ice slide",
  "queue-sort": "Queue sort",
  shepherd: "Shepherd",
  "inner-circle": "Inner circle",
};
/**
 * Games whose page is wider than tall: their frame spans the page at this aspect ratio instead of
 * sharing a column. Match tile group's page puts its settings form beside the board.
 */
const WIDE_GAME_ASPECTS = { runner: "12 / 5", "match-tile-group": "3 / 2" };

const loc = (dir) =>
  walk(dir, (f) => /\.(ts|rs)$/.test(f) && !/\.test\./.test(f) && !f.includes("/dist/")).reduce(
    (n, f) => n + read(f).split("\n").length,
    0,
  );

function docComment(game) {
  const rust = join(GAMES_DIR, game, "rust/src/lib.rs");
  if (existsSync(rust)) {
    const lines = read(rust)
      .split("\n")
      .filter((l) => l.startsWith("//!"))
      .map((l) => l.replace(/^\/\/! ?/, ""));
    if (lines.length) return lines.join(" ").trim();
  }
  const ts = join(GAMES_DIR, game, "typescript/src/index.ts");
  const m = existsSync(ts) && read(ts).match(/^\/\*\*([\s\S]*?)\*\//);
  return m
    ? m[1]
        .replace(/^\s*\* ?/gm, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}

export function collectGames() {
  return readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(GAMES_DIR, d.name, "ui")))
    .map((d) => {
      const dir = join(GAMES_DIR, d.name);
      const ui = join(dir, "ui");
      const renderers = readdirSync(ui, { withFileTypes: true })
        .filter((r) => r.isDirectory() && existsSync(join(ui, r.name, "index.html")))
        .map((r) => ({
          id: r.name,
          label: r.name === "dom-canvas" ? "Canvas" : "DOM elements",
          engines: ["typescript", "rust"].filter((e) =>
            existsSync(join(ui, "dist", r.name, `${e}.js`)),
          ),
        }));
      return {
        id: d.name,
        name: GAME_NAMES[d.name] ?? d.name,
        wideAspect: WIDE_GAME_ASPECTS[d.name] ?? null,
        description: docComment(d.name),
        renderers,
        playable: renderers.some((r) => r.engines.length),
        tsLoc: loc(join(dir, "typescript/src")),
        rustLoc: loc(join(dir, "rust/src")),
        hasRust: existsSync(join(dir, "rust")),
        isHyway: existsSync(join(dir, "hyway/game.hyway")),
      };
    });
}

/** Copy the built UI (HTML, styles, svg, bundles) into dist/play/<game>/. */
export function publishGames(games) {
  for (const game of games.filter((g) => g.playable)) {
    cpSync(join(GAMES_DIR, game.id, "ui"), join(distDir, "play", game.id), {
      recursive: true,
      filter: (src) => !/\.tsx?$/.test(src) && !/[\\/]wasm$/.test(src) && !src.endsWith(".map"),
    });
  }
}

export function gamesIndexPage(games) {
  const body = `
${pageHeader({ eyebrow: "Games", title: "Playable proofs of the toolkit", lead: "Each game has pure, UI-agnostic logic in both TypeScript and Rust (compiled to WebAssembly), rendered through interchangeable DOM and canvas front-ends." })}
<ul class="grid">
${games
  .map(
    (g) => `  <li><a class="card" href="${url(`games/${g.id}/`)}">
    <h2>${esc(g.name)}</h2>
    <p>${inlineCode(g.description)}</p>
    <div class="card__meta">${g.playable ? badge("Playable", "success") : badge("Source only")}${g.isHyway ? badge("Written in hyway", "accent") : ""}${badge("TypeScript", "accent")}${g.hasRust ? badge("Rust / wasm", "accent") : ""}${badge(`${g.renderers.length} renderers`)}</div>
  </a></li>`,
  )
  .join("\n")}
</ul>
<p>Build instructions live in the <a href="${url("docs/games/")}">games README</a>.</p>`;
  return { title: "Games", description: "Games built on hyway.", active: "games", body };
}

/** The game in its frame with a button per renderer and engine, and what it is made of. */
function playPanel(game) {
  const first = game.renderers.find((r) => r.engines.length);
  const engines = first?.engines ?? [];
  // Link the folder, not index.html: `serve` (npm run preview) redirects index.html to a URL without the
  // trailing slash and drops the query, which breaks the page's relative paths and its engine choice.
  const src = (r, e) => url(`play/${game.id}/${r.id}/?engine=${e}`);
  if (!first) {
    return `<p>This game has not been built for the web in this deployment. See the <a href="${url("docs/games/")}">build instructions</a>.</p>`;
  }
  return `<div class="${game.wideAspect ? "stack" : "split"}">
  <div>
    <div class="engine-switch" role="group" aria-label="Choose renderer and engine">
${game.renderers
  .flatMap((r) => r.engines.map((e) => ({ r, e })))
  .map(
    ({ r, e }, i) =>
      `      <button class="button button--ghost" type="button" data-play-src="${src(r, e)}" aria-pressed="${i === 0}">${esc(r.label)} · ${e === "rust" ? "Rust (wasm)" : "TypeScript"}</button>`,
  )
  .join("\n")}
    </div>
    <iframe class="play-frame${game.wideAspect ? " play-frame--wide" : ""}"${game.wideAspect ? ` style="aspect-ratio: ${game.wideAspect}"` : ""} data-play-frame title="${esc(game.name)}" src="${src(first, engines[0])}"></iframe>
  </div>
  <div>
    <h2 class="split__heading">Under the hood</h2>
    <dl class="stats">
      <div class="stat"><dt>TypeScript logic</dt><dd>${game.tsLoc} lines</dd></div>
      ${game.hasRust ? `<div class="stat"><dt>Rust logic</dt><dd>${game.rustLoc} lines</dd></div>` : ""}
      <div class="stat"><dt>Renderers</dt><dd>${game.renderers.length}</dd></div>
    </dl>
    <ul>
      <li>Logic: <a href="${treeUrl(`games/${game.id}/typescript`)}">typescript/</a>${game.hasRust ? ` · <a href="${treeUrl(`games/${game.id}/rust`)}">rust/</a>` : ""}</li>
      <li>Shared assets: <a href="${treeUrl(`games/${game.id}/ui/svg`)}">ui/svg/</a></li>
      <li>Built on <a href="${url("languages/")}">hyway core primitives</a>; see the <a href="${url("features/")}">feature results</a>.</li>
    </ul>
  </div>
</div>`;
}

export function gamePage(game) {
  const code = collectGameCode(game.id).map((tab) => ({ ...tab, body: codePanel(tab, game) }));
  const body = `
${breadcrumbs([{ label: "Games", href: url("games/") }, { label: game.name }])}
${pageHeader({ eyebrow: "Game", title: game.name, lead: inlineCode(game.description), actions: `<a class="button button--ghost" href="${treeUrl(`games/${game.id}`)}">Source</a>` })}
${tabs(`${game.name}: the game and its code`, [{ id: "play", label: "Play", body: playPanel(game) }, ...code])}`;
  return { title: game.name, description: game.description, active: "games", body };
}

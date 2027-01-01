# hyway site

Static GitHub Pages site generated from the repo: cucumber results (`features/`), TypeDoc and Rust API docs (`languages/`), playable games (`games/`) and Markdown docs. Build-only dependencies; nothing here ships in the packages.

```sh
npm install
npm run preview:local     # builds the library and game UIs, then the site with base /, and serves dist
```

`npm run build` alone builds for GitHub Pages, where every link starts with `/hyway/`; served locally at `/` that build has no styling and broken links. Use `build:local` (or `--base /`, or `BASE=/`) for anything served at the root.

Game pages are playable only once their UIs are built: `npm run build:games` builds the library, the tools with a page and every `build:ui:*` game. It includes the Rust (wasm) engines when `cargo` and `wasm-bindgen` are installed (see games/README.md), otherwise just the TypeScript ones. After a change to a game only, `npm run build:local` is enough to refresh the site.

## Game pages

A game's page has a tab for the game and one for each kind of its code: hyway (for a game with a `hyway/` folder), TypeScript, Rust and its scenarios. The files are the committed ones, found by `scripts/lib/game-code.mjs`: nothing is listed by hand, and a new game gets its tabs by having the usual folders. For a game written in hyway the page says that the other tabs are written out from the hyway files, which the library's scenarios hold to be true.

- **Links.** The open tab or file is kept in the URL (`/games/snake/#hyway-movement-hyway`). Without JavaScript every panel shows, one under the other.
- **Pausing.** Leaving the Play tab posts `hyway:leave` to the game's frame. A game with a clock hears it through `bindPageLeave` from `hyway/web`, pauses, and stays paused until the player resumes it. A hidden browser tab pauses it too.
- **Highlighting** happens at build time with [Shiki](https://shiki.style), so pages load no highlighter. `tools/editor/highlighting/hywayGrammar.mjs` is the grammar for `.hyway` files, shared with the editor: when the language gets a new word or mark, add it there. Colours are the `.code-*` rules in `assets/site.css`.

## Tools with a page

`/editor/` and `/algorithms/` are the pages that `tools/editor` and `tools/algorithms` build (`npm run build:games` builds them too), inside the site's layout. `scripts/lib/TOOLS.mjs` lists them, and the menu and the home page follow from it; `scripts/lib/tool-pages.mjs` puts each there with its scripts, styles and data. A site built without one says so on its page.

A new tool is a line in that list, a folder `tools/<id>` whose `npm run build` writes `page.html`, `main.js`, `<id>.css` and, for local use, `index.html` and `site.css` to `dist/`, and a build step in `.github/workflows/pages.yml`.

Each hyway file on a game's page has an Edit link that opens it in the editor.

Deployed by `.github/workflows/pages.yml` (set Settings → Pages → Source to "GitHub Actions"). The theme lives in `assets/site.css` as design tokens.

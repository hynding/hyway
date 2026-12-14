# hyway site

Static GitHub Pages site generated from the repo: cucumber results (`features/`), TypeDoc and Rust API docs (`languages/`), playable games (`games/`) and Markdown docs. Build-only dependencies; nothing here ships in the packages.

```sh
npm install
npm run preview:local     # builds the library and game UIs, then the site with base /, and serves dist
```

`npm run build` alone builds for GitHub Pages, where every link starts with `/hyway/`; served locally at `/` that build has no styling and broken links. Use `build:local` (or `--base /`, or `BASE=/`) for anything served at the root.

Game pages are playable only once their UIs are built: `npm run build:games` builds the library and every `build:ui:*` game. It includes the Rust (wasm) engines when `cargo` and `wasm-bindgen` are installed (see games/README.md), otherwise just the TypeScript ones. After a change to a game only, `npm run build:local` is enough to refresh the site.

Deployed by `.github/workflows/pages.yml` (set Settings → Pages → Source to "GitHub Actions"). The theme lives in `assets/site.css` as design tokens.

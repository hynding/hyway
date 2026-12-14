# hyway site

Static GitHub Pages site generated from the repo: cucumber results (`features/`), TypeDoc and Rust API docs (`languages/`), playable games (`games/`) and Markdown docs. Build-only dependencies; nothing here ships in the packages.

```sh
# prerequisites: languages/typescript deps installed and built, games UI built (see games/README.md)
(cd ../languages/typescript && npm install && npx tsc -b tsconfig.esm.json --force)
npm install
npm run preview:local     # builds with base / and serves dist
```

`npm run build` alone builds for GitHub Pages, where every link starts with `/hyway/`; served locally at `/` that build has no styling and broken links. Use `build:local` (or `--base /`, or `BASE=/`) for anything served at the root.

Deployed by `.github/workflows/pages.yml` (set Settings → Pages → Source to "GitHub Actions"). The theme lives in `assets/site.css` as design tokens.

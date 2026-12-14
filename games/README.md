# Games

`2048`, `snake` and `runner`, each with `typescript/` and `rust/` logic and a `ui/` directory:

- `ui/svg/` – SVG assets shared by the TypeScript and Rust UIs.
- `ui/dom-elements/`, `ui/dom-canvas/` – two renderers; each has `typescript.ts` and `rust.ts` (WebAssembly) entry points.

Build and serve (the Rust path needs `rustup target add wasm32-unknown-unknown` and `cargo install wasm-bindgen-cli`):

```sh
npm install
npm run build:ui:snake        # or build:ui:2048 / build:ui:runner; add `-- --skip-wasm` for TypeScript only
npx serve snake/ui            # open /dom-elements/index.html?engine=rust
```

## Runner

An infinite runner in a wide 2.4:1 view (close to the 2.39:1 cinema ratio). The stage spans the page width with no bars; the site embeds it in a frame of the same ratio.

| Key (or swipe) | Action | Gets past |
| --- | --- | --- |
| ↑ / W | jump | hurdle |
| ↓ / S | slide (in the air: drop fast, then slide on landing) | beam |
| → / D | shoot | drone |
| ← / A | kick backward | brute chasing from behind |

Space pauses, Enter restarts after a loss. Attacks run while jumping or sliding, and an action that can't run yet (a jump in the air, a second shot) waits a few ticks for its chance, so mixed waves are cleared by chaining keys.

Each level (3000 world units) raises the speed, shortens the gap between waves and, every few levels, allows bigger waves. Every step and cap is an option (`maxSpeed`, `maxWaveSize`, `minSpawnGap`, ...); the pages read `?maxSpeed=24&maxWaveSize=2`.

Art is data-driven, so real sprite sheets drop in without code changes:

- `ui/sprites.ts` – one horizontal strip per entity, with named animations. The player asks for the most specific pose first (`jumping-shooting`, then `shooting`, then `jumping`), so a sheet only needs the poses it has.
- `ui/parallax.ts` – background layers, back to front, each a seamless tile with a scroll factor.

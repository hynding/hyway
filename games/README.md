# Games

`2048` and `snake`, each with `typescript/` and `rust/` logic and a `ui/` directory:

- `ui/svg/` – SVG assets shared by the TypeScript and Rust UIs.
- `ui/dom-elements/`, `ui/dom-canvas/` – two renderers; each has `typescript.ts` and `rust.ts` (WebAssembly) entry points.

Build and serve (the Rust path needs `rustup target add wasm32-unknown-unknown` and `cargo install wasm-bindgen-cli`):

```sh
npm install
npm run build:ui:snake        # or build:ui:2048; add `-- --skip-wasm` for TypeScript only
npx serve snake/ui            # open /dom-elements/index.html?engine=rust
```

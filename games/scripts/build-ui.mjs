// Usage: node scripts/build-ui.mjs <2048|snake|runner|match-tile-group|ice-slide|queue-sort|shepherd|inner-circle> [--skip-wasm]
// Builds the Rust game to WebAssembly (needs the wasm32-unknown-unknown target and wasm-bindgen-cli),
// then bundles every UI entry point into <game>/ui/dist.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [game, ...flags] = process.argv.slice(2);
const crates = {
  2048: "game_2048",
  snake: "game_snake",
  runner: "game_runner",
  "match-tile-group": "game_match_tile_group",
  "ice-slide": "game_ice_slide",
  "queue-sort": "game_queue_sort",
  shepherd: "game_shepherd",
  "inner-circle": "game_inner_circle",
};
if (!crates[game]) {
  console.error(
    `Usage: node scripts/build-ui.mjs <${Object.keys(crates).join("|")}> [--skip-wasm]`,
  );
  process.exit(1);
}

const ui = join(root, game, "ui");
const wasmDir = join(ui, "wasm");
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: "inherit" });

if (!flags.includes("--skip-wasm")) {
  run("cargo", [
    "build",
    "--release",
    "--target",
    "wasm32-unknown-unknown",
    "--features",
    "wasm",
    "-p",
    `game-${game}`,
  ]);
  run("wasm-bindgen", [
    "--target",
    "web",
    "--out-dir",
    wasmDir,
    join(root, "target/wasm32-unknown-unknown/release", `${crates[game]}.wasm`),
  ]);
}

const hasWasm = existsSync(wasmDir);
const entries = [];
for (const mode of ["dom-elements", "dom-canvas"]) {
  entries.push(join(ui, mode, "typescript.ts"));
  if (hasWasm) entries.push(join(ui, mode, "rust.ts"));
  else console.warn(`No ${game}/ui/wasm: skipping ${mode}/rust.ts`);
}

const { build } = await import("esbuild");
await build({
  entryPoints: entries,
  outdir: join(ui, "dist"),
  outbase: ui,
  bundle: true,
  format: "esm",
  target: "es2022",
  sourcemap: true,
  // Top-level await in rust.ts; the wasm glue also locates its .wasm via import.meta.url.
  supported: { "top-level-await": true },
});

if (hasWasm) {
  for (const file of readdirSync(wasmDir).filter((f) => f.endsWith(".wasm"))) {
    for (const mode of ["dom-elements", "dom-canvas"]) {
      mkdirSync(join(ui, "dist", mode), { recursive: true });
      copyFileSync(join(wasmDir, file), join(ui, "dist", mode, file));
    }
  }
}
console.log(
  `Built ${game} UI. Serve ${ui} (e.g. npx serve ${ui}) and open /dom-elements/index.html?engine=rust`,
);

// Builds the hyway library and every game UI so the site's game pages are playable.
// Usage: npm run build:games. Builds the Rust (wasm) engines when cargo and wasm-bindgen are installed,
// otherwise only the TypeScript engines (games/scripts/build-ui.mjs --skip-wasm).
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { repoRoot } from "./lib/util.mjs";

const NPM = process.platform === "win32" ? "npm.cmd" : "npm";
const NPX = process.platform === "win32" ? "npx.cmd" : "npx";
const BUILD_UI_PREFIX = "build:ui:";

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
const isInstalled = (cmd) => spawnSync(cmd, ["--version"], { stdio: "ignore", shell: process.platform === "win32" }).status === 0;

const library = join(repoRoot, "languages/typescript");
const games = join(repoRoot, "games");

run(NPM, ["install"], library);
// --force because the tracked tsbuildinfo can skip emitting dist.
run(NPX, ["tsc", "-b", "tsconfig.esm.json", "--force"], library);
run(NPM, ["install"], games);

const scripts = Object.keys(JSON.parse(readFileSync(join(games, "package.json"), "utf8")).scripts);
const withWasm = isInstalled("cargo") && isInstalled("wasm-bindgen");
if (!withWasm) console.warn("cargo or wasm-bindgen not found: building the TypeScript engines only.");
for (const script of scripts.filter((name) => name.startsWith(BUILD_UI_PREFIX))) {
  run(NPM, ["run", script, ...(withWasm ? [] : ["--", "--skip-wasm"])], games);
}

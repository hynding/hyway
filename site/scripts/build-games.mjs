// Builds the hyway library, the tools with a page and every game UI, so the site's pages can be used.
// Usage: npm run build:games. Builds the Rust (wasm) engines only when the toolchain matches what
// games/Cargo.lock needs (wasm32 target, wasm-bindgen CLI of the locked version); otherwise it says
// what to install and builds the TypeScript engines only (games/scripts/build-ui.mjs --skip-wasm).
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOOLS } from "./lib/TOOLS.mjs";
import { repoRoot } from "./lib/util.mjs";

const IS_WINDOWS = process.platform === "win32";
const NPM = IS_WINDOWS ? "npm.cmd" : "npm";
const NPX = IS_WINDOWS ? "npx.cmd" : "npx";
const BUILD_UI_PREFIX = "build:ui:";
const WASM_TARGET = "wasm32-unknown-unknown";

const library = join(repoRoot, "languages/typescript");
const games = join(repoRoot, "games");

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: "inherit", shell: IS_WINDOWS });

/** A command's stdout, or null when it is missing or fails. */
function output(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: "utf8", shell: IS_WINDOWS });
  return result.status === 0 ? result.stdout : null;
}

/** The wasm-bindgen version games/Cargo.lock pins; the CLI must match it exactly. */
function lockedWasmBindgenVersion() {
  const lock = readFileSync(join(games, "Cargo.lock"), "utf8");
  return lock.match(/name = "wasm-bindgen"\r?\nversion = "([^"]+)"/)?.[1] ?? null;
}

/** Why the Rust engines can't be built here, or null when they can. */
function wasmBlocker() {
  if (output("cargo", ["--version"]) === null) return "cargo is not installed";
  const targets = output("rustup", ["target", "list", "--installed"]);
  if (targets !== null && !targets.includes(WASM_TARGET))
    return `run: rustup target add ${WASM_TARGET}`;
  const wanted = lockedWasmBindgenVersion();
  const installed = output("wasm-bindgen", ["--version"])?.match(/\d+\.\d+\.\d+/)?.[0];
  if (!installed) return `run: cargo install wasm-bindgen-cli --version ${wanted} --locked`;
  if (wanted && installed !== wanted) {
    return `wasm-bindgen ${installed} is installed but games/Cargo.lock needs ${wanted}; run: cargo install -f wasm-bindgen-cli --version ${wanted} --locked`;
  }
  return null;
}

run(NPM, ["install"], library);
// --force because the tracked tsbuildinfo can skip emitting dist.
run(NPX, ["tsc", "-b", "tsconfig.esm.json", "--force"], library);
run(NPM, ["install"], games);
for (const { id } of TOOLS) {
  run(NPM, ["install"], join(repoRoot, "tools", id));
  run(NPM, ["run", "build"], join(repoRoot, "tools", id));
}

const blocker = wasmBlocker();
if (blocker)
  console.warn(
    `\nSkipping the Rust (wasm) engines: ${blocker}\nBuilding the TypeScript engines only.\n`,
  );
const scripts = Object.keys(JSON.parse(readFileSync(join(games, "package.json"), "utf8")).scripts);
for (const script of scripts.filter((name) => name.startsWith(BUILD_UI_PREFIX))) {
  run(NPM, ["run", script, ...(blocker ? ["--", "--skip-wasm"] : [])], games);
}

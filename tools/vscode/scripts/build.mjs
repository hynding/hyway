// Builds the extension into dist/: its two scripts and the grammar VS Code colours hyway files with.
// Usage: npm run build, once languages/typescript is built.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { hywayGrammar } from "../../editor/highlighting/hywayGrammar.mjs";

const extensionRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(extensionRoot, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);

await build({
  entryPoints: {
    extension: join(extensionRoot, "src/extension.ts"),
    worker: join(extensionRoot, "src/toolchain/worker.ts"),
  },
  outdir: dist,
  outExtension: { ".js": ".cjs" },
  bundle: true,
  minify: true,
  keepNames: true,
  format: "cjs",
  platform: "node",
  // What the oldest VS Code that package.json names runs extensions on.
  target: "node22",
  external: ["vscode"],
});

writeFileSync(join(dist, "hyway.tmLanguage.json"), JSON.stringify(hywayGrammar));
cpSync(resolve(extensionRoot, "../../LICENSE"), join(extensionRoot, "LICENSE"));

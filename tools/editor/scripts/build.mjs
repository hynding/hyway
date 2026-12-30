// Builds the editor into dist/: its page, styles and scripts, and the hyway files it edits.
// Usage: npm run build, once languages/typescript is built. The site puts dist/ at /editor/, with
// page.html inside its own layout; index.html is the same page alone, for tests and local use.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { getLibraryScripts } from "./getLibraryScripts.mjs";
import { getProject } from "./getProject.mjs";

const editorRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(editorRoot, "../..");
const dist = join(editorRoot, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);

const buildScripts = (entryPoints, outdir) =>
  build({
    entryPoints,
    outdir,
    bundle: true,
    splitting: true,
    minify: true,
    format: "esm",
    target: "es2023",
  });

await Promise.all([
  buildScripts(
    {
      main: join(editorRoot, "src/main.ts"),
      worker: join(editorRoot, "src/toolchain/worker.ts"),
    },
    dist,
  ),
  // Not every browser lets a service worker import, so it is one script.
  build({
    entryPoints: [join(editorRoot, "src/play/playWorker.ts")],
    outdir: dist,
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2023",
  }),
  buildScripts(getLibraryScripts(root), join(dist, "library")),
]);

const page = readFileSync(join(editorRoot, "src/page.html"), "utf8");
writeFileSync(join(dist, "page.html"), page);
writeFileSync(join(dist, "project.json"), JSON.stringify(getProject(root)));
cpSync(join(editorRoot, "src/editor.css"), join(dist, "editor.css"));
cpSync(join(root, "site/assets/site.css"), join(dist, "site.css"));
writeFileSync(
  join(dist, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Editor · hyway</title>
<link rel="stylesheet" href="site.css">
<link rel="stylesheet" href="editor.css">
<script type="module" src="main.js"></script>
</head>
<body>
<main>
${page}</main>
</body>
</html>
`,
);

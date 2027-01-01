// Builds the page of algorithms into dist/. Usage: npm run build, once languages/typescript is built.
// The site puts dist/ at /algorithms/, with page.html inside its own layout; index.html is the same
// page alone, for tests and local use.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const toolRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(toolRoot, "../..");
const dist = join(toolRoot, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);

await build({
  entryPoints: [join(toolRoot, "src/main.ts")],
  outdir: dist,
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2023",
});

const page = readFileSync(join(toolRoot, "src/page.html"), "utf8");
writeFileSync(join(dist, "page.html"), page);
cpSync(join(toolRoot, "src/algorithms.css"), join(dist, "algorithms.css"));
cpSync(join(root, "site/assets/site.css"), join(dist, "site.css"));
writeFileSync(
  join(dist, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Algorithms · hyway</title>
<link rel="stylesheet" href="site.css">
<link rel="stylesheet" href="algorithms.css">
<script type="module" src="main.js"></script>
</head>
<body>
<main>
${page}</main>
</body>
</html>
`,
);

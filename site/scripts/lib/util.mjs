import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const repoRoot = resolve(siteRoot, "..");
export const distDir = join(siteRoot, "dist");
export const REPO_URL = "https://github.com/hynding/hyway";
export const BRANCH = "master";

// GitHub project pages are served from /<repo>/. For local preview, pass `--base /` (works in every
// shell, used by `npm run preview:local`) or set BASE=/; the flag wins over the variable.
const baseFlag = process.argv.indexOf("--base");
const baseArg = baseFlag === -1 ? undefined : process.argv[baseFlag + 1];
export const BASE = (baseArg ?? process.env.BASE ?? "/hyway/").replace(/\/?$/, "/");

export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** Escape text and turn `code` spans into <code>. */
export const inlineCode = (value) => esc(value).replace(/`([^`]+)`/g, "<code>$1</code>");

export const slug = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const url = (path = "") => BASE + path.replace(/^\//, "");

export const sourceUrl = (repoPath, line) =>
  `${REPO_URL}/blob/${BRANCH}/${repoPath}${line ? `#L${line}` : ""}`;

export const treeUrl = (repoPath) => `${REPO_URL}/tree/${BRANCH}/${repoPath}`;

export const read = (path) => readFileSync(path, "utf8");
export const exists = existsSync;

export function write(relPath, contents) {
  const target = join(distDir, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

export function walk(dir, filter = () => true) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === "node_modules" || name === "dist" || name === "target") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, filter));
    else if (filter(full)) out.push(full);
  }
  return out;
}

export const repoRel = (absolute) => relative(repoRoot, absolute).split("\\").join("/");

export const words = (name) =>
  String(name)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-\s]+/g, " ")
    .trim()
    .toLowerCase()
    .split(" ");

export const titleCase = (name) =>
  words(name)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

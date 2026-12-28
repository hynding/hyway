import { existsSync, readdirSync, readFileSync } from "fs";
import { basename, dirname, join } from "path";
import type { HywayLanguage } from "../../core/hyway/HywayLanguage.js";

/** An export a wrapping names: its language, the module it is reached through and its name. */
interface NamedExport {
  readonly language: HywayLanguage;
  readonly module: string;
  readonly name: string;
}

const TYPESCRIPT_MODULE = /^hyway\/(core|web|node)$/;
const TYPESCRIPT_SOURCES = "languages/typescript/src";
const RUST_CRATE = "hyway_core";
const RUST_SOURCES = "languages/rust/core/src";
const INNER_CAPITAL = /(?<=[a-z0-9])(?=[A-Z])/g;

/** Whether `index`, the module a folder is reached through, exports something by `line`. */
const isExported = (index: string, line: string): boolean =>
  existsSync(index) && readFileSync(index, "utf8").includes(line);

/** The text of `file` when `index`, the module its folder is reached through, exports it by `line`. */
const readExported = (file: string, index: string, line: string): string | null =>
  existsSync(file) && isExported(index, line) ? readFileSync(file, "utf8") : null;

/** Whether the `index.ts` of every folder above `folder`, up to its `layer`'s own, exports the one below. */
const isReached = (layer: string, folder: string): boolean => {
  if (folder === layer) return true;
  const above = dirname(folder);
  const line = `from "./${basename(folder)}/index.js"`;
  return isExported(join(above, "index.ts"), line) && isReached(layer, above);
};

const findTypeScriptSource = (root: string, { module, name }: NamedExport): string | null => {
  const layer = TYPESCRIPT_MODULE.exec(module)?.[1];
  if (layer === undefined) return null;
  const folder = join(root, TYPESCRIPT_SOURCES, layer);
  const file = readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((path) => basename(path) === `${name}.ts`)
    .map((path) => join(folder, path))
    .find((path) => isReached(folder, dirname(path)));
  if (file === undefined) return null;
  return readExported(file, join(dirname(file), "index.ts"), `from "./${name}.js"`);
};

const findRustSource = (root: string, { module, name }: NamedExport): string | null => {
  const [crate, ...folders] = module.split("::");
  if (crate !== RUST_CRATE) return null;
  const folder = join(root, RUST_SOURCES, ...folders);
  const file = name.replace(INNER_CAPITAL, "_").toLowerCase();
  const line = `pub use ${file}::${name};`;
  return readExported(join(folder, `${file}.rs`), join(folder, "mod.rs"), line);
};

/**
 * The source of the library file that declares an export, in the project at `root`: the file
 * named after it, in the folder a Rust module stands for or anywhere a TypeScript layer
 * exports from. Null when there is none or its folder's `index.ts` or `mod.rs` does not export it.
 */
export function findExportSource(root: string, named: NamedExport): string | null {
  return named.language === "rust"
    ? findRustSource(root, named)
    : findTypeScriptSource(root, named);
}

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

/** The text of `file` when `index`, the module its folder is reached through, exports it by `line`. */
const readExported = (file: string, index: string, line: string): string | null =>
  existsSync(file) && existsSync(index) && readFileSync(index, "utf8").includes(line)
    ? readFileSync(file, "utf8")
    : null;

const findTypeScriptSource = (root: string, { module, name }: NamedExport): string | null => {
  const layer = TYPESCRIPT_MODULE.exec(module)?.[1];
  if (layer === undefined) return null;
  const folder = join(root, TYPESCRIPT_SOURCES, layer);
  const place = readdirSync(folder, { recursive: true, encoding: "utf8" }).find(
    (path) => basename(path) === `${name}.ts`,
  );
  if (place === undefined) return null;
  const file = join(folder, place);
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
 * named after it, in the folder a Rust module stands for or anywhere in a TypeScript layer.
 * Null when there is none or its folder's `index.ts` or `mod.rs` does not export it.
 */
export function findExportSource(root: string, named: NamedExport): string | null {
  return named.language === "rust"
    ? findRustSource(root, named)
    : findTypeScriptSource(root, named);
}

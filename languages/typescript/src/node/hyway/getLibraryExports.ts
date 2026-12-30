import { existsSync, readFileSync } from "fs";
import { basename, dirname, join } from "path";
import type { HywayLibraryExport } from "../../core/hyway/HywayLibraryExport.js";

const TYPESCRIPT_SOURCES = "languages/typescript/src";
const TYPESCRIPT_LAYERS = ["core", "web", "node"];
const TYPESCRIPT_INDEX = "index.ts";
/** `export * from "./getMean.js"`, or the `index.js` of a folder. */
const TYPESCRIPT_EXPORT = /^export .*from "\.\/(.+)\.js";/gm;
const RUST_SOURCES = "languages/rust/core/src";
/** The crate is the core layer. */
const RUST_LAYER = "core";
const RUST_FOLDER = /^pub mod (\w+);/gm;
const RUST_EXPORT = /^pub use \w+::(\w+);/gm;

/** What the first group of `pattern` finds in the file, or nothing when it is not there. */
const findAll = (file: string, pattern: RegExp): string[] =>
  existsSync(file)
    ? [...readFileSync(file, "utf8").matchAll(pattern)].map(([, found = ""]) => found)
    : [];

const getTypeScriptExports = (sources: string, folder: string): HywayLibraryExport[] =>
  findAll(join(sources, folder, TYPESCRIPT_INDEX), TYPESCRIPT_EXPORT).flatMap((path) =>
    basename(path) === "index"
      ? getTypeScriptExports(sources, `${folder}/${dirname(path)}`)
      : [{ language: "typescript", folder, name: basename(path) }],
  );

/** The exports of the Rust module `file`, whose own modules are in `source`. */
const getRustExports = (file: string, source: string, folder: string): HywayLibraryExport[] => [
  ...findAll(file, RUST_EXPORT).map((name) => ({ language: "rust" as const, folder, name })),
  ...findAll(file, RUST_FOLDER).flatMap((module) => {
    const inner = join(source, module);
    return getRustExports(join(inner, "mod.rs"), inner, `${folder}/${module.replaceAll("_", "-")}`);
  }),
];

/**
 * Everything the libraries of the project at `root` export: in TypeScript what the `index.ts`
 * of a layer reaches, in Rust what the crate's modules make public.
 */
export function getLibraryExports(root: string): HywayLibraryExport[] {
  const rust = join(root, RUST_SOURCES);
  return [
    ...TYPESCRIPT_LAYERS.flatMap((layer) =>
      getTypeScriptExports(join(root, TYPESCRIPT_SOURCES), layer),
    ),
    ...getRustExports(join(rust, "lib.rs"), rust, RUST_LAYER),
  ];
}

import { getSourceName } from "./getSourceName.ts";
import { RUST_METHODS } from "./RUST_METHODS.ts";
import type { RustSource } from "./RustSource.ts";

/**
 * Where a library function is in Rust, by its path in TypeScript. Unless it is a method there, its
 * path follows from the names (docs/naming.md): snake case, and no `get` before a name.
 */
export const getRustSource = (source: string): RustSource => {
  const method = RUST_METHODS[source];
  if (method !== undefined) return method;
  const name = getSourceName(source)
    .replace(/^get/u, "")
    .replace(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`)
    .replace(/^_/u, "");
  const folder = source.slice(0, source.lastIndexOf("/") + 1).replaceAll("-", "_");
  return { path: `${folder}${name}`, name };
};

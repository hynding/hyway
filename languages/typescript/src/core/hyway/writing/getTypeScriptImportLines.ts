import type { HywayImport } from "./HywayImport.js";

const getSpecifier = (used: HywayImport): string =>
  used.name === used.local ? used.name : `${used.name} as ${used.local}`;

/**
 * One import line per module the uses come from, in the order of the modules. `keyword` is
 * `import`, or `import type` for types.
 */
export const getTypeScriptImportLines = (
  uses: readonly HywayImport[],
  keyword: "import" | "import type",
): string[] =>
  [...new Set(uses.map((used) => used.module))].sort().map((module) => {
    const names = uses.filter((used) => used.module === module).map(getSpecifier);
    return `${keyword} { ${names.join(", ")} } from "${module}";`;
  });

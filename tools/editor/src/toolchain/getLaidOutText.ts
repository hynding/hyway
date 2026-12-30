import type { HywayWrittenFile } from "hyway/core";
import type { Plugin } from "prettier";
import { format } from "prettier/standalone";

/** The project's .prettierrc.json. */
const PRINT_WIDTH = 100;

/** What Prettier needs for each file ending, loaded when a file with it is first shown. */
const PARSERS: Readonly<Record<string, { parser: string; load: () => Promise<Plugin[]> }>> = {
  ts: {
    parser: "typescript",
    load: () =>
      Promise.all([import("prettier/plugins/typescript"), import("prettier/plugins/estree")]),
  },
  css: { parser: "css", load: async () => [await import("prettier/plugins/postcss")] },
  yaml: { parser: "yaml", load: async () => [await import("prettier/plugins/yaml")] },
  html: {
    parser: "html",
    load: () =>
      Promise.all([
        import("prettier/plugins/html"),
        import("prettier/plugins/typescript"),
        import("prettier/plugins/babel"),
        import("prettier/plugins/estree"),
      ]),
  },
};

const getEnding = (path: string): string => path.slice(path.lastIndexOf(".") + 1);

/**
 * A written-out file as the project's formatter lays it out. Rust's formatter does not run in a
 * browser, so Rust is given as it was written. Rejects when Prettier cannot read the file.
 */
export async function getLaidOutText({ path, text }: HywayWrittenFile): Promise<string> {
  const known = PARSERS[getEnding(path)];
  if (known === undefined) return text;
  const plugins = await known.load();
  return format(text, { parser: known.parser, plugins, printWidth: PRINT_WIDTH });
}

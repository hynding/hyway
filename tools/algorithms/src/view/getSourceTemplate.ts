import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import { getRustSource } from "./getRustSource.ts";
import { getSourceName } from "./getSourceName.ts";

const LANGUAGES_URL = "https://github.com/hynding/hyway/blob/master/languages";

const getLink = (path: string, name: string): NodeTemplate => [
  "a",
  { href: `${LANGUAGES_URL}/${path}` },
  ["code", name],
];

/** Links to a library function in TypeScript and in Rust. */
export const getSourceTemplate = (source: string): NodeTemplate => {
  const { path, name } = getRustSource(source);
  return [
    "li",
    getLink(`typescript/src/core/${source}.ts`, getSourceName(source)),
    " and in Rust ",
    getLink(`rust/core/src/${path}.rs`, name),
  ];
};

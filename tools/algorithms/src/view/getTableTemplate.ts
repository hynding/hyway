import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import type { Table } from "../lab/Table.ts";

/** A table whose rows are named by their first cell. */
export const getTableTemplate = ({ caption, head, rows }: Table): NodeTemplate => [
  "table",
  ["caption", caption],
  ["thead", ["tr", head.map((name): NodeTemplate => ["th", { scope: "col" }, name])]],
  [
    "tbody",
    rows.map(([name = "", ...cells]): NodeTemplate => [
      "tr",
      ["th", { scope: "row" }, name],
      cells.map((cell): NodeTemplate => ["td", cell]),
    ]),
  ],
];

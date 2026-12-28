import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayParsingEntry } from "./HywayParsingEntry.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";

/** The reader of a table with a row for each value of a shape, under the names of its fields. */
export function getTypeScriptShapeTable(
  game: HywayGame,
  shape: HywayItem,
  type: string,
): HywayParsingEntry {
  const name = typeScriptParsingNames.getTableReaderName(shape.phrase);
  const getFields = (): string[] =>
    shape.fields.map((field) => {
      const read = typeScriptParsingNames.getRead(
        getWrittenForm(game, field.type),
        `read("${field.name}")`,
      );
      return `${toCamelCase(field.name)}: ${read},`;
    });
  return {
    name,
    getLines: () => [
      `/** Reads the step's table: a ${shape.phrase} per row, under the names of its fields. */`,
      `export function ${name}(table: DataTable): ${type}[] {`,
      "const [names = [], ...rows] = table.raw();",
      "return rows.map((row) => {",
      "const read = (name: string): string => getRequiredItem(row, names.indexOf(name));",
      "return {",
      ...getFields(),
      "};",
      "});",
      "}",
    ],
  };
}

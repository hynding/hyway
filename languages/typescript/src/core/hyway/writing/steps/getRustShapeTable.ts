import type { HywayItem } from "../../HywayItem.js";
import type { HywayGame } from "../HywayGame.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayParsingEntry } from "./HywayParsingEntry.js";
import { rustParsingNames } from "./rustParsingNames.js";

/** The reader of a table with a row for each value of a shape, under the names of its fields. */
export function getRustShapeTable(
  game: HywayGame,
  shape: HywayItem,
  type: string,
): HywayParsingEntry {
  const name = rustParsingNames.getTableReaderName(shape.phrase);
  const getFields = (): string[] =>
    shape.fields.map((field) => {
      const read = rustParsingNames.getRead(
        getWrittenForm(game, field.type),
        `read("${field.name}")`,
      );
      return `${field.name.replaceAll(" ", "_")}: ${read},`;
    });
  return {
    name,
    getLines: () => [
      `/// Reads the step's table: a ${shape.phrase} per row, under the names of its fields.`,
      `pub fn ${name}(step: &Step) -> Vec<${type}> {`,
      'let table = step.table.as_ref().expect("the step has a table");',
      'let (names, rows) = table.rows.split_first().expect("the table names its fields");',
      "let read_row = |row: &Vec<String>| {",
      "let read = |name: &str| {",
      "let place = names.iter().position(|each| each == name);",
      'row[place.expect("the table has a column for each field")].clone()',
      "};",
      `${type} {`,
      ...getFields(),
      "}",
      "};",
      "rows.iter().map(read_row).collect()",
      "}",
    ],
  };
}

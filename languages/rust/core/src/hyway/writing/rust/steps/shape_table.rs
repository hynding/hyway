use super::parsing_names;
use crate::hyway::writing::rust::snake_name;
use crate::hyway::writing::steps::GameSteps;
use crate::hyway::writing::Written;
use crate::hyway::HywayItem;

/// How every reader of a table of shapes finds a cell: by the name its column has.
const ROW_LINES: [&str; 7] = [
    "let table = step.table.as_ref().expect(\"the step has a table\");",
    "let (names, rows) = table.rows.split_first().expect(\"the table names its fields\");",
    "let read_row = |row: &Vec<String>| {",
    "let read = |name: &str| {",
    "let place = names.iter().position(|each| each == name);",
    "row[place.expect(\"the table has a column for each field\")].clone()",
    "};",
];

/// The lines of the reader of a table with a row for each value of a shape, under the names of its
/// fields.
pub fn shape_table(steps: &GameSteps, shape: &HywayItem, type_name: &str) -> Written<Vec<String>> {
    let phrase = &shape.phrase;
    let name = parsing_names::table_reader(phrase);
    let mut lines = vec![
        format!("/// Reads the step's table: a {phrase} per row, under the names of its fields."),
        format!("pub fn {name}(step: &Step) -> Vec<{type_name}> {{"),
    ];
    lines.extend(ROW_LINES.map(str::to_owned));
    lines.push(format!("{type_name} {{"));
    for field in &shape.fields {
        let form = steps.form(&field.type_name)?;
        let read = parsing_names::read(&form, &format!("read(\"{}\")", field.name));
        lines.push(format!("{}: {read},", snake_name(&field.name)));
    }
    lines.extend(["}", "};", "rows.iter().map(read_row).collect()", "}"].map(str::to_owned));
    Ok(lines)
}

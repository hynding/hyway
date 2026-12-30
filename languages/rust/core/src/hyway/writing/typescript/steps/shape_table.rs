use super::parsing_names;
use crate::hyway::writing::steps::GameSteps;
use crate::hyway::writing::Written;
use crate::hyway::HywayItem;
use crate::patterns::naming_conventions::camel_case;

/// The lines of the reader of a table with a row for each value of a shape, under the names of its
/// fields.
pub fn shape_table(steps: &GameSteps, shape: &HywayItem, type_name: &str) -> Written<Vec<String>> {
    let phrase = &shape.phrase;
    let name = parsing_names::table_reader(phrase);
    let mut lines = vec![
        format!(
            "/** Reads the step's table: a {phrase} per row, under the names of its fields. */"
        ),
        format!("export function {name}(table: DataTable): {type_name}[] {{"),
        "const [names = [], ...rows] = table.raw();".to_owned(),
        "return rows.map((row) => {".to_owned(),
        "const read = (name: string): string => getRequiredItem(row, names.indexOf(name));"
            .to_owned(),
        "return {".to_owned(),
    ];
    for field in &shape.fields {
        let form = steps.form(&field.type_name)?;
        let read = parsing_names::read(&form, &format!("read(\"{}\")", field.name));
        lines.push(format!("{}: {read},", camel_case(&field.name)));
    }
    lines.extend(["};", "});", "}"].map(str::to_owned));
    Ok(lines)
}

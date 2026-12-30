use super::{parsing_names, StepLines};
use crate::hyway::writing::steps::{
    cucumber_expression, is_table_line, step_body, world_name, GameSteps, Placeholder,
    PlaceholderUse, WorldName, WrittenStep, EVENTS, OPTIONS,
};
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayStep};
use crate::patterns::naming_conventions::camel_case;

/// What the step's function takes the placeholder as.
fn parameter(placeholder: &Placeholder) -> String {
    let name = camel_case(placeholder.name);
    if placeholder.taken == PlaceholderUse::Read {
        return format!("{name}Text: string");
    }
    let is_number = type_names::is_number(&placeholder.type_name);
    format!("{name}: {}", if is_number { "number" } else { "string" })
}

/// A variable for a value the world always holds.
fn held(name: &str) -> WorldName {
    WorldName {
        name: name.to_owned(),
        start: None,
        line: format!("const {name} = this.{name};"),
    }
}

/// The names of the world a step may read as variables: what the steps keep, the options and the
/// events.
fn world_names(steps: &GameSteps) -> Vec<WorldName> {
    let kept = steps.kept.iter().map(|kept| {
        let (name, local) = (&kept.name, camel_case(&kept.name));
        WorldName {
            start: Some(format!("this.{local} = ")),
            line: format!("const {local} = this.known(this.{local}, \"{name}\");"),
            name: local,
        }
    });
    let mut names = vec![held(OPTIONS)];
    names.extend(kept);
    names.push(held(EVENTS));
    names
}

/// The line that reads a placeholder's text into a value.
fn read(steps: &GameSteps, placeholder: &Placeholder) -> Written {
    let local = camel_case(placeholder.name);
    let form = steps.form(&placeholder.type_name)?;
    let read = parsing_names::read(&form, &format!("{local}Text"));
    Ok(format!("const {local} = {read};"))
}

fn written_step(steps: &GameSteps, step: &HywayStep) -> Written<WrittenStep> {
    let plan = steps.plan(step)?;
    let mut parameters = vec![format!("this: {}", world_name(steps.game))];
    parameters.extend(plan.placeholders.iter().map(parameter));
    if step.lines.iter().any(is_table_line) {
        parameters.push("table: DataTable".to_owned());
    }
    let mut body = Vec::new();
    for placeholder in &plan.placeholders {
        if placeholder.taken == PlaceholderUse::Read {
            body.push(read(steps, placeholder)?);
        }
    }
    let lines = StepLines::new(steps, &plan).lines(&step.lines)?;
    body.extend(step_body(lines, &world_names(steps)));
    let expression = cucumber_expression(&step.sentence, &plan.placeholders);
    Ok(WrittenStep {
        header: vec![format!(
            "{}(\"{expression}\", function ({}) {{",
            step.word,
            parameters.join(", ")
        )],
        body,
    })
}

/// Every step of the game's `## Steps` as TypeScript, in the order the game file has them.
pub fn written_steps(steps: &GameSteps) -> Written<Vec<WrittenStep>> {
    let all = steps.game.file.steps.iter();
    all.map(|step| written_step(steps, step)).collect()
}

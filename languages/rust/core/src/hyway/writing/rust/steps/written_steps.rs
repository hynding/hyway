use super::{kept_type, parsing_names, StepLines, GAME, WORLD};
use crate::hyway::writing::rust::{snake_name, Ownership, UNREAD};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{
    cucumber_expression, is_mentioned, is_table_line, joined_words, step_body, world_name,
    GameSteps, Placeholder, PlaceholderUse, StepPlan, WorldName, WrittenStep, EVENTS, OPTIONS,
};
use crate::hyway::writing::Written;
use crate::hyway::HywayStep;

/// A variable for a value the world always holds, read through `borrow`.
fn held(name: &str, borrow: &str) -> WorldName {
    WorldName {
        name: name.to_owned(),
        start: None,
        line: format!("let {name} = {borrow}{WORLD}.{name};"),
    }
}

/// The names of the world a step may read as variables: what the steps keep, the options and the
/// events.
fn world_names(steps: &GameSteps) -> Vec<WorldName> {
    let game = steps.game;
    let is_copied = Ownership::new(&Scope::of_game(game)).is_copied(&game.options.phrase);
    let mut names = vec![held(OPTIONS, if is_copied { "" } else { "&" })];
    names.extend(steps.kept.iter().map(|kept| {
        let (name, local) = (&kept.name, snake_name(&kept.name));
        let is_changed = kept_type(game, kept, &str::to_owned).is_changed;
        let borrow = if is_changed { "as_mut" } else { "as_ref" };
        WorldName {
            start: Some(format!("{WORLD}.{local} = ")),
            line: format!(
                "let {local} = {WORLD}.{local}.{borrow}()\
                 .expect(\"no {name}: add a step that sets it\");"
            ),
            name: local,
        }
    }));
    names.push(held(EVENTS, "&"));
    names
}

/// The game as a variable, which the lines after a new one is made borrow.
fn borrowed_game(lines: &StepLines) -> WorldName {
    let borrow = if lines.is_changing() {
        "as_mut"
    } else {
        "as_ref"
    };
    WorldName {
        name: GAME.to_owned(),
        start: Some(format!("{WORLD}.state = ")),
        line: format!(
            "let {GAME} = {WORLD}.state.{borrow}()\
             .expect(\"no game: add a step that creates a new game\");"
        ),
    }
}

/// The line that reads a placeholder's text into a value.
fn read(steps: &GameSteps, placeholder: &Placeholder) -> Written {
    let local = snake_name(placeholder.name);
    let form = steps.form(&placeholder.type_name)?;
    let read = parsing_names::read(&form, &format!("{local}_text"));
    Ok(format!("let {local} = {read};"))
}

/// What the step's function takes beside the world.
fn parameters(plan: &StepPlan, lines: &StepLines) -> Written<Vec<String>> {
    let taken = plan.placeholders.iter().map(|placeholder| {
        let is_read = placeholder.taken == PlaceholderUse::Read;
        let ending = if is_read { "_text" } else { "" };
        let type_name = lines.parameter_type(placeholder)?;
        Ok(format!(
            "{}{ending}: {type_name}",
            snake_name(placeholder.name)
        ))
    });
    let mut taken = taken.collect::<Written<Vec<_>>>()?;
    if plan.step.lines.iter().any(is_table_line) {
        taken.push("step: &Step".to_owned());
    }
    Ok(taken)
}

fn written_step(steps: &GameSteps, step: &HywayStep) -> Written<WrittenStep> {
    let plan = steps.plan(step)?;
    let writer = StepLines::new(steps, &plan)?;
    let taken = parameters(&plan, &writer)?;
    let mut body = Vec::new();
    for placeholder in &plan.placeholders {
        if placeholder.taken == PlaceholderUse::Read {
            body.push(read(steps, placeholder)?);
        }
    }
    let lines = writer.lines(&step.lines)?;
    let mut names = world_names(steps);
    names.push(borrowed_game(&writer));
    body.extend(step_body(lines, &names));
    // A step that only makes something and looks at it takes the world, as every step does,
    // unnamed.
    let is_world_read = is_mentioned(&body.join("\n"), WORLD);
    let world = if is_world_read { WORLD } else { UNREAD };
    let mut parameters = vec![format!("{world}: &mut {}", world_name(steps.game))];
    parameters.extend(taken);
    let expression = cucumber_expression(&step.sentence, &plan.placeholders);
    // A sentence with nothing to take out of it is matched as it is.
    let is_plain = plan.placeholders.is_empty();
    let matching = if is_plain { "" } else { "expr = " };
    let attribute = format!(
        "#[{}({matching}\"{expression}\")]",
        step.word.to_lowercase()
    );
    // The function is named after the sentence, placeholders and all.
    let name = joined_words(&step.sentence, '_');
    let (name, parameters) = (name.trim_matches('_'), parameters.join(", "));
    Ok(WrittenStep {
        header: vec![attribute, format!("fn {name}({parameters}) {{")],
        body,
    })
}

/// Every step of the game's `## Steps` as Rust, in the order the game file has them.
pub fn written_steps(steps: &GameSteps) -> Written<Vec<WrittenStep>> {
    let all = steps.game.file.steps.iter();
    all.map(|step| written_step(steps, step)).collect()
}

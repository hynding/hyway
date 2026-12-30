use super::{defaults_name, CUCUMBER, GAME_MODULE};
use crate::hyway::type_names;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, game_type_names, world_name, GameSteps};
use crate::hyway::writing::typescript::{ExpressionWriter, STATE};
use crate::hyway::writing::{Game, Written};
use crate::patterns::naming_conventions::camel_case;

/// How every world ends: the game it holds, and the check that an earlier step left a value.
const METHOD_LINES: [&str; 9] = [
    "return this.known(this.state, \"game\");",
    "}",
    "",
    "/** A value an earlier step put in the world; an error when none did. */",
    "known<Value>(value: Value | null, name: string): Value {",
    "if (value === null) throw new Error(`no ${name}: add a step that sets it`);",
    "return value;",
    "}",
    "}",
];

/// What the world holds, one line for each.
fn field_lines(steps: &GameSteps, type_name: &dyn Fn(&str) -> String) -> Vec<String> {
    let game = steps.game;
    let options = &game.options.phrase;
    let mut lines = vec![
        format!(
            "options: {} = {};",
            type_name(options),
            defaults_name(options)
        ),
        format!("state: {} | null = null;", type_name(&game.state.phrase)),
    ];
    if let Some(events) = game.events() {
        let events = type_name(&type_names::list(&events.phrase));
        lines.push(format!("events: {events} = [];"));
    }
    lines.extend(steps.kept.iter().map(|kept| {
        let (name, kept) = (camel_case(&kept.name), type_name(&kept.type_name));
        format!("{name}: {kept} | null = null;")
    }));
    lines
}

/// A game's TypeScript world: the scenario state its steps share. It holds the options, the game,
/// the events the last transition provided and each name the steps keep with `let`.
pub fn world_code(game: &Game) -> Written {
    let steps = GameSteps::new(game)?;
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, STATE, STATE);
    let type_name = |phrase: &str| expressions.type_name(phrase);
    let world = world_name(game);
    let defaults = defaults_name(&game.options.phrase);
    let state = type_name(&game.state.phrase);
    let title = &game.file.title;
    let mut body = vec![
        format!("/** Scenario state for the {title} steps: what one step leaves for the next. */"),
        format!("export class {world} extends World {{"),
    ];
    body.extend(field_lines(&steps, &type_name));
    body.extend([
        String::new(),
        "/** The game under test. */".to_owned(),
        format!("get game(): {state} {{"),
    ]);
    body.extend(METHOD_LINES.map(str::to_owned));
    let body = body.join("\n");
    let types = game_type_names(game, &body, &type_name);
    let types = types.into_iter().collect::<Vec<_>>().join(", ");
    let imports = [
        format!("import {{ setWorldConstructor, World }} from \"{CUCUMBER}\";"),
        format!("import {{ {defaults} }} from \"{GAME_MODULE}\";"),
        format!("import type {{ {types} }} from \"{GAME_MODULE}\";"),
    ];
    let set = format!("setWorldConstructor({world});");
    Ok(block_text(&[imports.join("\n"), body, set]))
}

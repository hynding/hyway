use super::{TypeNamer, GAME_MODULE};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{engine_plan, Done, EnginePlan, Given, Shown};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, game_type_names};
use crate::hyway::writing::typescript::{doc_lines, ExpressionWriter, STATE};
use crate::hyway::writing::{Game, Written};
use crate::patterns::naming_conventions::camel_case;

/// One value of the snapshot, whose lists are the game's own and not to be changed.
fn shown_lines(shown: &Shown, namer: TypeNamer) -> Vec<String> {
    let is_list = type_names::is_list(&shown.type_name);
    let lent = if is_list { "readonly " } else { "" };
    let type_name = namer(&shown.type_name);
    let mut lines = doc_lines(&shown.about, "");
    lines.push(format!("{}: {lent}{type_name};", camel_case(&shown.name)));
    lines
}

/// One method of the engine, under the description of the transition it does; `events` is what it
/// gives when it reports.
fn done_lines(done: &Done, events: &str, namer: TypeNamer) -> Vec<String> {
    let taken = done.host_inputs().map(|given| {
        let input = given.input;
        format!("{}: {}", camel_case(&input.name), namer(&input.type_name))
    });
    let taken = taken.collect::<Vec<_>>().join(", ");
    let given = match done.gives {
        Given::Events => events.to_owned(),
        Given::Answer => namer(type_names::YES_OR_NO),
        Given::Nothing | Given::KeptEvents => "void".to_owned(),
    };
    let mut lines = Vec::new();
    if !done.is_starting() {
        lines = doc_lines(&done.item.description, "");
    }
    lines.push(format!("{}({taken}): {given};", camel_case(done.name)));
    lines
}

/// What the engine has: its snapshot, and a method for each thing it does or works out when asked.
fn method_lines(plan: &EnginePlan, namer: TypeNamer) -> Vec<String> {
    let reported = plan.reported.map_or("", |events| &events.phrase);
    let events = namer(&type_names::list(reported));
    let mut lines = vec!["snapshot(): Snapshot;".to_owned()];
    for done in &plan.does {
        lines.extend(done_lines(done, &events, namer));
    }
    for shown in &plan.asked {
        lines.extend(doc_lines(&shown.about, ""));
        let type_name = namer(&shown.type_name);
        lines.push(format!("{}(): {type_name};", camel_case(&shown.name)));
    }
    lines
}

/// What a game's renderers and engines share, from its `## Engine`: the snapshot a renderer reads,
/// with each value in the game's own type, and the engine it drives.
pub fn engine_types_code(game: &Game) -> Written {
    let plan = engine_plan(game)?;
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, STATE, STATE);
    let namer: TypeNamer = &|phrase| expressions.type_name(phrase);
    let shows = plan
        .shows
        .iter()
        .flat_map(|shown| shown_lines(shown, namer));
    let shows = shows.collect::<Vec<_>>().join("\n");
    let snapshot = format!(
        "/** What a renderer reads from a game, whichever language runs it. */
export interface Snapshot {{
{shows}
}}"
    );
    let methods = method_lines(&plan, namer).join("\n");
    let engine = format!(
        "/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */
export interface Engine {{
{methods}
}}"
    );
    let types = game_type_names(game, &format!("{snapshot}\n{engine}"), namer);
    let types: Vec<String> = types.into_iter().collect();
    let mut imports = String::new();
    if !types.is_empty() {
        let types = types.join(", ");
        imports = format!("import type {{ {types} }} from \"{GAME_MODULE}\";");
    }
    Ok(block_text(&[imports, snapshot, engine]))
}

use std::collections::BTreeSet;

use super::{ENGINE_IMPORT, GAME_MODULE};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{
    engine_plan, Done, EnginePlan, Given, InputKind, Shown, ShownKind,
};
use crate::hyway::writing::item_kinds::is_written_item;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::block_text;
use crate::hyway::writing::typescript::{ExpressionWriter, STATE};
use crate::hyway::writing::{Game, Written};
use crate::patterns::naming_conventions::camel_case;

const OPTIONS: &str = "options";
const RANDOM: &str = "random";

/// The call of a transition: the state first unless it starts one, then what it takes.
fn call(expressions: &ExpressionWriter, done: &Done) -> String {
    let given = done.inputs.iter().map(|given| match given.kind {
        InputKind::Options => OPTIONS.to_owned(),
        InputKind::Random => RANDOM.to_owned(),
        _ => camel_case(&given.input.name),
    });
    let state = (!done.is_starting()).then(|| STATE.to_owned());
    let inputs = state
        .into_iter()
        .chain(given)
        .collect::<Vec<_>>()
        .join(", ");
    format!("{}({inputs})", expressions.item_name(done.item))
}

/// The state a call gives, which stands beside the events when there are any.
fn given_state(expressions: &ExpressionWriter, done: &Done) -> String {
    let call = call(expressions, done);
    if done.is_eventful() {
        format!("{call}.state")
    } else {
        call
    }
}

/// One method of the engine. A yes or no is whether the transition gave another state.
fn done_text(expressions: &ExpressionWriter, done: &Done) -> String {
    let taken = done.host_inputs();
    let taken = taken.map(|given| camel_case(&given.input.name));
    let taken = taken.collect::<Vec<_>>().join(", ");
    let body = match done.gives {
        Given::Events => format!(
            "const result = {};\n{STATE} = result.state;\nreturn result.events;",
            call(expressions, done)
        ),
        Given::Answer => format!(
            "const next = {};\nconst isAccepted = next !== {STATE};\n{STATE} = next;\nreturn \
             isAccepted;",
            call(expressions, done)
        ),
        Given::Nothing | Given::KeptEvents => {
            format!("{STATE} = {};", given_state(expressions, done))
        }
    };
    format!("{}({taken}) {{\n{body}\n}},", camel_case(done.name))
}

/// What the engine works out when asked, whose list is the host's to change. A snapshot only lends a
/// list, and no state changes one it holds.
fn asked_text(expressions: &ExpressionWriter, shown: &Shown) -> Written {
    let type_name = &shown.type_name;
    let value = expressions.value(&shown.source, type_name)?;
    let is_listed = shown.kind == ShownKind::Flat && type_names::is_list(type_name);
    let name = camel_case(&shown.name);
    Ok(if is_listed && !type_names::is_optional(type_name) {
        format!("{name}: () => [...{value}],")
    } else {
        format!("{name}: () => {value},")
    })
}

/// What the engine is: its snapshot, and a method for each thing it does or works out when asked.
fn member_lines(expressions: &ExpressionWriter, plan: &EnginePlan) -> Written<Vec<String>> {
    let mut lines = vec!["snapshot: (): Snapshot => ({".to_owned()];
    for shown in &plan.shows {
        let value = expressions.value(&shown.source, &shown.type_name)?;
        lines.push(format!("{}: {value},", camel_case(&shown.name)));
    }
    lines.push("}),".to_owned());
    lines.extend(plan.does.iter().map(|done| done_text(expressions, done)));
    for shown in &plan.asked {
        lines.push(asked_text(expressions, shown)?);
    }
    Ok(lines)
}

/// The names of the game's items the engine's `code` calls.
fn called_names(game: &Game, expressions: &ExpressionWriter, code: &str) -> BTreeSet<String> {
    let items = game.items.iter().filter(|item| is_written_item(item));
    let names = items.map(|item| expressions.item_name(item));
    let is_called = |name: &String| {
        code.contains(&format!("{name}({STATE}")) || code.contains(&format!(" = {name}("))
    };
    names.filter(is_called).collect()
}

/// The engine a renderer drives, over a game's TypeScript: it starts from the options it is given,
/// draws from the random it is given, and keeps the latest state.
pub fn engine_code(game: &Game) -> Written {
    let scope = Scope::of_game(game);
    let mut fields = game.state.fields.iter();
    let is_kept = fields.any(|field| field.name == game.options.phrase);
    // A state that does not keep the options is read beside the ones the engine was given.
    let path = format!("{STATE}.{OPTIONS}");
    let path = if is_kept { &path } else { OPTIONS };
    let expressions = &ExpressionWriter::new(&scope, STATE, path);
    let plan = engine_plan(game)?;
    let state = expressions.type_name(&game.state.phrase);
    let options = expressions.type_name(&game.options.phrase);
    let mut inputs = format!("{OPTIONS}: {options}");
    let mut drawing = String::new();
    let start = given_state(expressions, &plan.start);
    let members = member_lines(expressions, &plan)?.join("\n");
    let mut types = vec![state.clone(), options];
    if !plan.random_type.is_empty() {
        let random = expressions.type_name(plan.random_type);
        inputs = format!("{inputs}, {RANDOM}: {random}");
        drawing = format!(" and draws from `{RANDOM}`");
        types.push(random);
    }
    types.sort();
    let body = format!(
        "/** The TypeScript game as an engine: it starts from `{OPTIONS}`{drawing}. */
export function createTypeScriptEngine({inputs}): Engine {{
let {STATE}: {state} = {start};
return {{
{members}
}};
}}"
    );
    let called = called_names(game, expressions, &body).into_iter();
    let called = called.collect::<Vec<_>>().join(", ");
    let types = types.join(", ");
    let imports = format!(
        "import {{ {called} }} from \"{GAME_MODULE}\";
import type {{ {types} }} from \"{GAME_MODULE}\";
{ENGINE_IMPORT}"
    );
    Ok(block_text(&[imports, body]))
}

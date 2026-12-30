use super::{
    constructor, done_method, event_blocks, reader_block, shared_blocks, shown_method,
    snapshot_method, type_block, Binding, OPTIONS, RANDOM,
};
use crate::hyway::type_names;
use crate::hyway::writing::engine::{
    carried_types, engine_plan, flat_inputs, game_class_name, EnginePlan,
};
use crate::hyway::writing::rust::steps::{export_uses, use_line};
use crate::hyway::writing::rust::{ExpressionWriter, LANGUAGE};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, game_type_names};
use crate::hyway::writing::{Game, Written};

const STATE_PATH: &str = "self.state";
const OPTIONS_PATH: &str = "self.options";
/// The most inputs a function takes before Clippy asks for a struct (`clippy.toml`).
const MOST_INPUTS: usize = 3;
const DESCRIPTION: &str =
    "//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.";

/// The lints flat inputs set off, which nothing but a flat API excuses; "" for none.
fn expected_lints(plan: &EnginePlan) -> String {
    let made_of = plan.options.len() + usize::from(plan.seeded.is_some());
    // A method also takes the game itself.
    let does = plan.does.iter().map(|done| flat_inputs(done).len() + 1);
    let most = does.fold(made_of, usize::max);
    let mut options = plan.options.iter();
    let is_flagged = options.any(|option| option.type_name == type_names::YES_OR_NO);
    let many = (most > MOST_INPUTS).then_some("clippy::too_many_arguments,\n");
    let flags = is_flagged.then_some("clippy::fn_params_excessive_bools,\n");
    let lints: String = many.into_iter().chain(flags).collect();
    if lints.is_empty() {
        return lints;
    }
    format!(
        "#![expect(\n{lints}reason = \"wasm-bindgen exports take flat values, not an options \
         struct\"\n)]"
    )
}

/// What the class holds beside the state, each only if one of its methods reads it.
fn held_names(methods: &[String]) -> Vec<&'static str> {
    let is_read = |name: &&str| {
        let read = format!("self.{name}");
        methods.iter().any(|method| method.contains(&read))
    };
    [RANDOM, OPTIONS].into_iter().filter(is_read).collect()
}

/// The class JavaScript sees: the game, with the random and the options its methods read.
fn holder_block(binding: Binding, plan: &EnginePlan, held: &[&str]) -> String {
    let Binding { game, expressions } = binding;
    let random = plan.seeded.and_then(|item| item.wraps.get(LANGUAGE));
    let random = random.map_or("", |export| &export.name);
    let options = expressions.type_name(&game.options.phrase);
    let held = held.iter().map(|name| {
        let type_name = if *name == RANDOM { random } else { &options };
        format!("{name}: {type_name},\n")
    });
    let held: String = held.collect();
    let class_name = game_class_name(game);
    let state = expressions.type_name(&game.state.phrase);
    format!(
        "#[wasm_bindgen(js_name = {class_name})]\npub struct Game {{\nstate: {state},\n{held}}}"
    )
}

/// The choices whose words a host gives, each once.
fn given_choices<'p>(plan: &'p EnginePlan) -> Vec<&'p str> {
    let options = plan.options.iter().map(|option| option.type_name.as_str());
    let listed = options.filter(|type_name| type_names::is_list(type_name));
    let words = plan.does.iter().filter_map(|done| done.word());
    let words = words.map(|given| given.input.type_name.as_str());
    let mut choices: Vec<&'p str> = Vec::new();
    for choice in listed.map(type_names::item).chain(words) {
        if !choices.contains(&choice) {
            choices.push(choice);
        }
    }
    choices
}

/// The functions and the class of the bindings, a block each.
fn body_blocks(binding: Binding, plan: &EnginePlan) -> Written<Vec<String>> {
    let mut methods = vec![snapshot_method(binding, &plan.shows)?];
    methods.extend(plan.does.iter().map(|done| done_method(binding, done)));
    for shown in &plan.asked {
        methods.push(shown_method(binding, shown)?);
    }
    let held = held_names(&methods);
    methods.insert(0, constructor(binding, plan, &held)?);
    let mut blocks = Vec::new();
    for choice in given_choices(plan) {
        blocks.push(reader_block(binding, choice)?);
    }
    let carried = carried_types(binding.game, plan)?.into_iter();
    blocks.extend(carried.map(|item| type_block(binding, item)));
    if let Some(events) = plan.reported {
        blocks.extend(event_blocks(binding, events));
    }
    blocks.push(holder_block(binding, plan, &held));
    let class_name = game_class_name(binding.game);
    let methods = methods.join("\n\n");
    blocks.push(format!(
        "#[wasm_bindgen(js_class = {class_name})]\nimpl Game {{\n{methods}\n}}"
    ));
    let mut shared = shared_blocks(&blocks.join("\n"))?;
    shared.extend(blocks);
    Ok(shared)
}

/// A game's Rust bindings for WebAssembly: a class that holds a game, its options and its random,
/// with a method for its snapshot and one for each thing its engine does, and the functions that
/// flatten the events it reports.
pub fn bindings_code(game: &Game) -> Written {
    let plan = engine_plan(game)?;
    let scope = Scope::of_game(game);
    // The seed is a name of the constructor, so the call that makes the random can read it.
    for seed in plan.seeded.iter().flat_map(|item| &item.inputs) {
        scope.set_local(&seed.name, &seed.type_name);
    }
    let expressions = ExpressionWriter::new(&scope, STATE_PATH, OPTIONS_PATH);
    let binding = Binding {
        game,
        expressions: &expressions,
    };
    let body = body_blocks(binding, &plan)?;
    let code = body.join("\n");
    let type_name = |phrase: &str| expressions.type_name(phrase);
    let mut uses = export_uses(game, &code, &type_name);
    uses.push("use wasm_bindgen::prelude::*;".to_owned());
    let own = use_line("crate", game_type_names(game, &code, &type_name));
    let lints = expected_lints(&plan);
    let head = if lints.is_empty() {
        DESCRIPTION.to_owned()
    } else {
        format!("{DESCRIPTION}\n{lints}")
    };
    let mut blocks = vec![head, uses.join("\n"), own.unwrap_or_default()];
    blocks.extend(body);
    Ok(block_text(&blocks))
}

use std::collections::{BTreeMap, BTreeSet};

use super::{written_steps, Parsing, CUCUMBER, GAME_MODULE};
use crate::hyway::writing::constants::public_constant_names;
use crate::hyway::writing::item_kinds::{is_written_item, is_written_kind};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{block_text, is_mentioned, world_name, GameSteps, WrittenStep};
use crate::hyway::writing::typescript::{ExpressionWriter, STATE};
use crate::hyway::writing::used_imports::used_imports;
use crate::hyway::writing::{Game, Written};

/// One import line for `names` of a module, in their order; no line for no names.
fn import_line(names: impl IntoIterator<Item = String>, module: &str) -> Option<String> {
    let names: BTreeSet<String> = names.into_iter().collect();
    let names: Vec<String> = names.into_iter().collect();
    let line = || format!("import {{ {} }} from \"{module}\";", names.join(", "));
    (!names.is_empty()).then(line)
}

/// What the steps' code takes from the wrapped exports, one line per module.
fn wrapped_imports(game: &Game, code: &str) -> Vec<String> {
    let mut modules: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for used in used_imports(game, code, &str::to_owned) {
        if !used.is_type && !used.module.is_empty() {
            modules.entry(used.module).or_default().push(used.name);
        }
    }
    let lines = modules.into_iter();
    lines
        .filter_map(|(module, names)| import_line(names, &module))
        .collect()
}

/// A game's TypeScript step definitions: one per step of its `## Steps`, under what they import
/// from cucumber, the wrapped exports, the game, its parsing module and its world.
pub fn steps_code(game: &Game) -> Written {
    let steps = GameSteps::new(game)?;
    let written = written_steps(&steps)?;
    let code = WrittenStep::bodies(&written);
    let scope = Scope::of_game(game);
    let expressions = &ExpressionWriter::new(&scope, STATE, STATE);
    let called = game
        .items
        .iter()
        .filter(|item| is_written_kind(item) && is_written_item(item) && !item.is_private)
        .map(|item| expressions.item_name(item))
        .chain(public_constant_names(game));
    let steps = &steps;
    let parsing = Parsing { steps, expressions };
    let parsing = parsing.entries().into_iter().map(|entry| entry.name);
    let is_used = |name: &String| is_mentioned(&code, name);
    let words = game.file.steps.iter().map(|step| step.word.clone());
    let mut imports = Vec::new();
    if is_mentioned(&code, "assert") {
        imports.push("import assert from \"node:assert/strict\";".to_owned());
    }
    imports.extend(import_line(words, CUCUMBER));
    if is_mentioned(&WrittenStep::headers(&written), "DataTable") {
        imports.push(format!("import type {{ DataTable }} from \"{CUCUMBER}\";"));
    }
    imports.extend(wrapped_imports(game, &code));
    imports.extend(import_line(called.filter(is_used), GAME_MODULE));
    imports.extend(import_line(parsing.filter(is_used), "./parsing.ts"));
    let world = world_name(game);
    imports.push(format!("import type {{ {world} }} from \"./world.ts\";"));
    let mut blocks = vec![imports.join("\n")];
    blocks.extend(written.iter().map(|step| step.text("});")));
    Ok(block_text(&blocks))
}

use std::collections::BTreeMap;

use super::{item_code, type_blocks, ExpressionWriter, DEQUE, LANGUAGE, SELF};
use crate::hyway::named_words::is_named_in;
use crate::hyway::writing::ordered_topics::written_items;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::used_imports::{used_imports, UsedImport};
use crate::hyway::writing::{Game, Written};

/// One `use` line per module the uses come from, in the order of the modules. `keyword` is `use`,
/// or `pub use` for what the module hands on.
fn use_lines<'u>(uses: impl Iterator<Item = &'u UsedImport>, keyword: &str) -> Vec<String> {
    let mut modules: BTreeMap<&str, Vec<String>> = BTreeMap::new();
    for used in uses {
        let names = modules.entry(&used.module).or_default();
        names.push(if used.name == used.local {
            used.name.clone()
        } else {
            format!("{} as {}", used.name, used.local)
        });
    }
    let lines = modules.into_iter().map(|(module, names)| {
        let named = match names.as_slice() {
            [only] => only.clone(),
            _ => format!("{{{}}}", names.join(", ")),
        };
        format!("{keyword} {module}::{named};")
    });
    lines.collect()
}

/// A module built only with a feature, for each feature the layout names.
fn feature_lines(game: &Game) -> Vec<String> {
    let features = game.file.features.get(LANGUAGE).into_iter().flatten();
    features
        .flat_map(|(feature, module)| {
            [
                format!("#[cfg(feature = \"{feature}\")]"),
                format!("pub mod {module};"),
            ]
        })
        .collect()
}

/// A game's whole Rust module: its description, its feature modules, what it uses and hands on, the
/// types its game file defines, and every item of its topics as a method of the state.
pub fn file_code(game: &Game) -> Written {
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, SELF, SELF);
    let mut written = type_blocks(game, &expressions)?;
    let methods = written_items(game, item_code)?.join("\n\n");
    let state = expressions.type_name(&game.state.phrase);
    written.push(format!("impl {state} {{\n{methods}\n}}"));
    let code = written.join("\n\n");
    let uses = used_imports(game, &code, &|phrase| expressions.type_name(phrase));
    let is_kept_in_deque = is_named_in(&code, DEQUE);
    let collections = is_kept_in_deque.then(|| format!("use std::collections::{DEQUE};"));
    let description = game.file.description.iter();
    let heads = [
        description.map(|line| format!("//! {line}")).collect(),
        feature_lines(game),
        collections.into_iter().collect(),
        use_lines(uses.iter().filter(|used| !used.is_type), "use"),
        use_lines(uses.iter().filter(|used| used.is_type), "pub use"),
    ];
    let heads = heads.iter().filter(|block| !block.is_empty());
    let mut blocks: Vec<String> = heads.map(|block| block.join("\n")).collect();
    blocks.push(code);
    Ok(format!("{}\n", blocks.join("\n\n")))
}

use super::type_blocks::type_blocks;
use super::{doc_lines, import_lines, item_code, ExpressionWriter, STATE};
use crate::hyway::writing::ordered_topics::written_items;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::used_imports::{used_imports, UsedImport};
use crate::hyway::writing::{Game, Written};

/// The lines above a file's own code: what it imports, then the wrapped types it hands on under
/// its own names, and the types the language writes in its own words.
fn import_blocks(uses: &[UsedImport]) -> [Vec<String>; 2] {
    let imported = || uses.iter().filter(|used| !used.module.is_empty());
    let types = || imported().filter(|used| used.is_type);
    let mut imports = import_lines(imported().filter(|used| !used.is_type), "import");
    imports.extend(import_lines(types(), "import type"));
    let names: Vec<&str> = types().map(|used| used.local.as_str()).collect();
    let mut handed_on = Vec::new();
    if !names.is_empty() {
        handed_on.push(format!("export type {{ {} }};", names.join(", ")));
    }
    let own = uses.iter().filter(|used| used.module.is_empty());
    handed_on.extend(own.filter_map(|used| {
        let written_as = used.written_as.as_ref()?;
        Some(format!("export type {} = {written_as};", used.local))
    }));
    [imports, handed_on]
}

/// A game's whole TypeScript module: its description, its imports, the types its game file defines
/// and every item of its topics, a blank line between each.
pub fn file_code(game: &Game) -> Written {
    let scope = Scope::of_game(game);
    let expressions = ExpressionWriter::new(&scope, STATE, STATE);
    let mut written = type_blocks(game, &expressions)?;
    written.extend(written_items(game, item_code)?);
    let code = written.join("\n\n");
    let uses = used_imports(game, &code, &|phrase| expressions.type_name(phrase));
    let [imports, handed_on] = import_blocks(&uses);
    let mut blocks = vec![doc_lines(&game.file.description, ""), imports, handed_on];
    blocks.retain(|block| !block.is_empty());
    let mut blocks: Vec<String> = blocks.iter().map(|block| block.join("\n")).collect();
    blocks.push(code);
    Ok(format!("{}\n", blocks.join("\n\n")))
}

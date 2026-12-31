use std::collections::BTreeSet;

use super::picture_lines::picture_lines;
use super::{PagePlan, PageWriter, DEFAULTS};
use crate::hyway::writing::item_kinds::{is_constant, is_written_kind};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::steps::{game_type_names, is_mentioned};
use crate::hyway::writing::typescript::import_lines;
use crate::hyway::writing::used_imports::used_imports;
use crate::hyway::writing::Written;
use crate::hyway::HywayItem;

const GAME_MODULE: &str = "../typescript/src/index.ts";
const ENGINE_MODULE: &str = "./engine.ts";
const PAGE_VALUES: [&str; 2] = ["getPosedFrame", "getPoseTicks"];
const PAGE_TYPES: [&str; 6] = [
    "BoardScene",
    "BoardSprite",
    "GamePage",
    "PageOverlay",
    "PosedPicture",
    "SettingsForm",
];

/// An import of `values` and `types` from one module; `None` for one of nothing.
fn import_line((values, types): (&[&str], &[&str]), module: &str) -> Option<String> {
    if values.is_empty() && types.is_empty() {
        return None;
    }
    if values.is_empty() {
        let types = types.join(", ");
        return Some(format!("import type {{ {types} }} from \"{module}\";"));
    }
    let types = types.iter().map(|name| format!("type {name}"));
    let names: Vec<String> = values
        .iter()
        .map(|name| (*name).to_owned())
        .chain(types)
        .collect();
    let names = names.join(", ");
    Some(format!("import {{ {names} }} from \"{module}\";"))
}

impl PageWriter<'_> {
    /// The game's own constants and functions that the written `code` of its page uses.
    fn game_values(&self, code: &str) -> BTreeSet<String> {
        let own = &self.plan.file.items;
        let shown = &self.scope.game.items;
        let items = self.plan.game.items.iter();
        let constant = &self.plan.game.map.naming.constant;
        let name = |item: &HywayItem| {
            if is_constant(item) {
                constant.name(&item.phrase)
            } else {
                self.expressions.item_name(item)
            }
        };
        items
            .filter(|item| is_constant(item) || (is_written_kind(item) && item.wraps.is_empty()))
            .filter(|item| shown.get(&item.phrase) == Some(*item) && !own.contains(item))
            .map(name)
            .filter(|name| is_mentioned(code, name))
            .collect()
    }

    /// What the written `code` imports: from the library, the game and its engine, in that order.
    fn page_imports(&self, code: &str) -> Vec<String> {
        let game = self.plan.game;
        let namer = |phrase: &str| self.expressions.type_name(phrase);
        let uses = used_imports(game, code, &namer);
        let uses = uses.iter().filter(|used| !used.module.is_empty());
        let (types, values): (Vec<_>, Vec<_>) = uses.partition(|used| used.is_type);
        let mut lines = import_lines(values, "import");
        lines.extend(import_lines(types.iter().copied(), "import type"));
        let is_used = |name: &&&str| code.contains(**name);
        let page_values: Vec<&str> = PAGE_VALUES.iter().filter(is_used).copied().collect();
        let page_types: Vec<&str> = PAGE_TYPES.iter().filter(is_used).copied().collect();
        lines.extend(import_line((&page_values, &page_types), "hyway/web"));
        // A type of the library comes from there: the game hands on only those its own code names.
        let mut from_game = game_type_names(game, code, &namer);
        from_game.retain(|name| types.iter().all(|used| used.local != *name));
        let values = self.game_values(code);
        let defaults = code.contains(DEFAULTS).then_some(DEFAULTS);
        let values = values.iter().map(String::as_str);
        let values: Vec<&str> = defaults.into_iter().chain(values).collect();
        let from_game: Vec<&str> = from_game.iter().map(String::as_str).collect();
        lines.extend(import_line((&values, &from_game), GAME_MODULE));
        lines.push(format!(
            "import type {{ Engine, Snapshot }} from \"{ENGINE_MODULE}\";"
        ));
        lines
    }
}

/// A game's page in TypeScript, for `startGamePage` of `hyway/web`: what it keeps, its pictures,
/// its own items, its overlay, the scene its board shows, and what its buttons, keys and clock do
/// to the engine. Fails for a value or an action the engine does not have.
pub fn page_code(plan: &PagePlan) -> Written {
    let scope = Scope::new(&plan.shown_game, &plan.board);
    let writer = PageWriter::new(plan, &scope);
    let mut items = writer.item_blocks()?;
    let above = [
        writer.kept_lines(),
        writer.view_lines()?,
        picture_lines(&plan.file.pictures),
    ];
    let written = [
        writer.overlay_lines()?,
        writer.scene_lines()?,
        writer.setting_reader_lines()?,
        writer.page_lines()?,
    ];
    items.extend(written.iter().map(|lines| lines.join("\n")));
    let actions = writer.view_action_blocks(&items.join("\n"))?;
    let mut blocks: Vec<String> = above.iter().map(|lines| lines.join("\n")).collect();
    blocks.extend(actions);
    blocks.extend(items);
    blocks.retain(|block| !block.is_empty());
    let code = blocks.join("\n\n");
    let imports = writer.page_imports(&code).join("\n");
    Ok(format!("{imports}\n\n{code}\n"))
}

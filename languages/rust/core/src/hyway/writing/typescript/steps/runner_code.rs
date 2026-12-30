use crate::hyway::writing::steps::features_folder;
use crate::hyway::writing::Game;

/// A game's TypeScript test runner, which is cucumber-js's settings: the scenarios of the game's
/// features folder that are tagged for TypeScript, bound by every file of its tests.
pub fn runner_code(game: &Game) -> String {
    let folder = features_folder(game);
    let lines = [
        "default:",
        "  tags: \"@typescript\"",
        "  paths:",
        &format!("    - \"../../../{folder}/**/*.feature\""),
        "  import:",
        "    - \"tests/**/*.ts\"",
        "",
    ];
    lines.join("\n")
}

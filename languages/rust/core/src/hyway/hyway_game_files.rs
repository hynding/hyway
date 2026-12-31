use super::writing::{feature_path, refuse_unknown_steps, Game};
use super::{
    hyway_bindings_code, hyway_engine_code, hyway_engine_types_code, hyway_feature_text,
    hyway_file_code, hyway_page_files, hyway_parsing_code, hyway_picture_files, hyway_runner_code,
    hyway_steps_code, hyway_world_code, HywayError, HywayLanguage, HywaySources, HywayWrittenFile,
};
use HywayLanguage::{Rust, TypeScript};

type Written = Result<Vec<HywayWrittenFile>, HywayError>;

/// The files of `texts`, each with its path in `folder`.
fn files<const COUNT: usize>(
    folder: &str,
    texts: [(&str, Result<String, HywayError>); COUNT],
) -> Written {
    let files = texts.into_iter().map(|(path, text)| {
        Ok(HywayWrittenFile {
            path: format!("{folder}/{path}"),
            text: text?,
        })
    });
    files.collect()
}

/// A game's feature files, one per topic that has scenarios.
fn features(sources: &HywaySources, game: &Game) -> Written {
    let topics = game.topics.iter().zip(&sources.topics);
    let topics = topics.filter(|(topic, _)| !topic.scenarios.is_empty());
    let files = topics.map(|(topic, text)| {
        Ok(HywayWrittenFile {
            path: feature_path(game, topic),
            text: hyway_feature_text(text, &[TypeScript, Rust])?,
        })
    });
    files.collect()
}

/// What lets a host drive the game in either language.
fn adapters(sources: &HywaySources, folder: &str) -> Written {
    files(
        folder,
        [
            ("rust/src/wasm.rs", hyway_bindings_code(sources)),
            ("ui/engine.ts", hyway_engine_types_code(sources)),
            (
                "ui/engine-typescript.ts",
                hyway_engine_code(sources, TypeScript),
            ),
            ("ui/engine-rust.ts", hyway_engine_code(sources, Rust)),
        ],
    )
}

/// The game's page and what starts it, for a game that has one, and the pictures it draws.
fn page(sources: &HywaySources, folder: &str) -> Written {
    let name = folder.rsplit('/').next().unwrap_or(folder);
    let mut written = hyway_page_files(sources, name)?;
    written.extend(hyway_picture_files(sources)?);
    for file in &mut written {
        file.path = format!("{folder}/{}", file.path);
    }
    Ok(written)
}

/// What runs the game's scenarios in both languages.
fn tests(sources: &HywaySources, folder: &str) -> Written {
    let mut written = files(
        &format!("{folder}/typescript"),
        [
            ("cucumber.yaml", hyway_runner_code(sources, TypeScript)),
            ("tests/game-steps.ts", hyway_steps_code(sources, TypeScript)),
            ("tests/parsing.ts", hyway_parsing_code(sources, TypeScript)),
            ("tests/world.ts", hyway_world_code(sources, TypeScript)),
        ],
    )?;
    written.extend(files(
        &format!("{folder}/rust/tests/cucumber"),
        [
            ("main.rs", hyway_runner_code(sources, Rust)),
            ("steps/game.rs", hyway_steps_code(sources, Rust)),
            ("parsing.rs", hyway_parsing_code(sources, Rust)),
            ("world.rs", hyway_world_code(sources, Rust)),
        ],
    )?);
    Ok(written)
}

/// Every file a game's hyway files write, in the order of their paths: its module in each language, a
/// feature file per topic that has scenarios, its adapters when it has an `## Engine`, its page when a
/// file has a `## Page`, the pictures a file draws, and its tests when it has `## Steps`. `folder` is the game's own folder from
/// the project's root (`games/snake`). Code is not laid out: its language's formatter does that.
///
/// # Errors
/// A `HywayError` for a step of a scenario that its `## Steps` gives no meaning, and for whatever the function that writes a file gives one for.
pub fn hyway_game_files(sources: &HywaySources, folder: &str) -> Written {
    let game = Game::new(sources, TypeScript)?;
    let mut written = features(sources, &game)?;
    written.extend(files(
        folder,
        [
            (
                "typescript/src/index.ts",
                hyway_file_code(sources, TypeScript),
            ),
            ("rust/src/lib.rs", hyway_file_code(sources, Rust)),
        ],
    )?);
    if game.file.engine.is_some() {
        written.extend(adapters(sources, folder)?);
    }
    written.extend(page(sources, folder)?);
    if !game.file.steps.is_empty() {
        written.extend(tests(sources, folder)?);
    }
    refuse_unknown_steps(&game)?;
    written.sort_by(|left, right| left.path.cmp(&right.path));
    Ok(written)
}

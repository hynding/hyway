use super::writing::{rust, typescript, Game};
use super::{HywayError, HywayLanguage, HywaySources};

/// A game's test runner in `language`: what runs the scenarios of the game's features folder
/// (`features/games/<title>`) that are tagged for the language, against the step definitions
/// `hyway_steps_code` writes. Rust's is the `main.rs` of its cucumber test, which fails on a skipped
/// step; TypeScript's is cucumber-js's `cucumber.yaml`, laid out. Rust's code is not laid out:
/// rustfmt does that.
///
/// # Errors
/// A `HywayError` for a hyway file that cannot be read.
pub fn hyway_runner_code(
    sources: &HywaySources,
    language: HywayLanguage,
) -> Result<String, HywayError> {
    let game = Game::new(sources, language)?;
    Ok(match language {
        HywayLanguage::TypeScript => typescript::steps::runner_code(&game),
        HywayLanguage::Rust => rust::steps::runner_code(&game),
    })
}

use super::scenario_steps::{scenario_steps, ScenarioStep};
use super::step_pattern::StepPattern;
use super::{cucumber_expression, GameSteps};
use crate::hyway::writing::{refusal, Game, Written};

/// Refuses the first step of the scenarios of the game's topics that none under its `## Steps` gives
/// a meaning. A step is found by its word too, since Rust's cucumber goes by it, and one of an
/// outline is asked about with each row of its examples. A game with no `## Steps` may have any: its
/// tests are not written from its hyway files.
pub fn refuse_unknown_steps(game: &Game) -> Written<()> {
    if game.file.steps.is_empty() {
        return Ok(());
    }
    let steps = GameSteps::new(game)?;
    let known = game.file.steps.iter().map(|step| {
        let plan = steps.plan(step)?;
        let expression = cucumber_expression(&step.sentence, &plan.placeholders);
        Ok((step.word.as_str(), StepPattern::read(&expression)))
    });
    let known: Vec<_> = known.collect::<Written<_>>()?;
    let is_known = |word: &str, sentence: &str| {
        let mut known = known.iter().filter(|(known, _)| *known == word);
        known.any(|(_, pattern)| pattern.is_fitting(sentence))
    };
    let scenarios = game.topics.iter().flat_map(|topic| &topic.scenarios);
    for ScenarioStep { word, sentences } in scenarios.flat_map(|text| scenario_steps(text)) {
        if let Some(unknown) = sentences.iter().find(|said| !is_known(&word, said)) {
            return Err(refusal(format!(
                "hyway cannot find the step \"{word} {unknown}\""
            )));
        }
    }
    Ok(())
}

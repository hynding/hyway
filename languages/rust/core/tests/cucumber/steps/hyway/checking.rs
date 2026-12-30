use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::hyway::hyway_wrapping_problems;

use super::parsing::{parse_language, parse_sources};
use crate::steps::docstring::docstring;
use crate::world::CoreWorld;

const RANDOM: &str = "# random (@)

    Wraps
        In typescript, written as () => number
        In rust, Rng from hyway_core::random
            written as &mut impl Rng
";

#[given("the hyway wrapping of random")]
fn random_wrapping(world: &mut CoreWorld) {
    world.hyway.wrappings.push(RANDOM.to_owned());
}

#[given(expr = "the {word} export {string} is:")]
fn export(world: &mut CoreWorld, step: &Step, language: String, name: String) {
    let declared = (parse_language(&language), name);
    let source = docstring(step).to_owned();
    world.hyway.exports.insert(declared, source);
}

#[when("I check the hyway wrapping")]
fn check(world: &mut CoreWorld) {
    let sources = parse_sources(&world.hyway);
    let exports = &world.hyway.exports;
    let problems =
        hyway_wrapping_problems(&sources.wrappings, &sources.maps, |language, _, name| {
            exports.get(&(language, name.to_owned())).cloned()
        });
    let mut problems = problems.expect("the wrappings and the maps can be read");
    world.hyway.problems = problems.swap_remove(0);
}

#[then("the wrapping should have no problems")]
fn no_problems(world: &mut CoreWorld) {
    assert_eq!(world.hyway.problems, Vec::<String>::new());
}

#[then("the wrapping's problems should be")]
fn problems_are(world: &mut CoreWorld, step: &Step) {
    assert_eq!(world.hyway.problems.join("\n"), docstring(step));
}

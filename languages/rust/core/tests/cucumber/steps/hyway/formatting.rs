use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::hyway::formatted_hyway;

use crate::steps::docstring::docstring;
use crate::world::{CoreWorld, HywayFormatting};

/// A file's text, which ends in a line break as a doc string's does not.
fn file_text(step: &Step) -> String {
    format!("{}\n", docstring(step))
}

#[when(expr = "I format the hyway file {string}:")]
fn format_file(world: &mut CoreWorld, step: &Step, path: String) {
    let written = file_text(step);
    world.hyway.formatting = HywayFormatting {
        formatted: formatted_hyway(&written, &path),
        path,
        written,
    };
}

#[then("the formatted hyway should be:")]
fn formatted_is(world: &mut CoreWorld, step: &Step) {
    let HywayFormatting {
        path, formatted, ..
    } = &world.hyway.formatting;
    assert_eq!(*formatted, file_text(step));
    let again = formatted_hyway(formatted, path);
    assert_eq!(again, *formatted, "formatting it again changes it");
}

#[then("the hyway file should be as it was")]
fn file_is_kept(world: &mut CoreWorld) {
    let formatting = &world.hyway.formatting;
    assert_eq!(formatting.formatted, formatting.written);
}

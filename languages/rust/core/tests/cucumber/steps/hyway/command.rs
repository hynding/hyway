use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};

use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::hyway::HywayLanguage;

use super::parsing::map_text;
use crate::steps::docstring::docstring;
use crate::world::{CoreWorld, HywayProject};

/// How many projects this run has made, which gives each a folder of its own.
static PROJECT_COUNT: AtomicUsize = AtomicUsize::new(0);

/// The path of the scenario's project file, in a folder made for its first one.
fn project_path(world: &mut CoreWorld, file: &str) -> PathBuf {
    let project = world.hyway.project.get_or_insert_with(|| {
        let count = PROJECT_COUNT.fetch_add(1, Ordering::Relaxed);
        let name = format!("hyway-project-{}-{count}", std::process::id());
        HywayProject {
            folder: std::env::temp_dir().join(name),
        }
    });
    project.folder.join(file)
}

fn write_project_file(world: &mut CoreWorld, file: &str, text: &str) {
    let path = project_path(world, file);
    let folder = path.parent().expect("the file is in the project's folder");
    fs::create_dir_all(folder).expect("the folder can be made");
    fs::write(&path, text).expect("the file can be written");
}

#[given(expr = "the project's file {string} is")]
fn project_file(world: &mut CoreWorld, step: &Step, file: String) {
    write_project_file(world, &file, docstring(step));
}

#[given("the project has each language's map")]
fn project_maps(world: &mut CoreWorld) {
    for language in [HywayLanguage::TypeScript, HywayLanguage::Rust] {
        let map = map_text(&world.hyway, language);
        let file = format!("languages/hyway/maps/{}.yaml", language.name());
        write_project_file(world, &file, &map);
    }
}

#[given(expr = "I ran the hyway command {string}")]
#[when(expr = "I run the hyway command {string}")]
fn run_command(world: &mut CoreWorld, words: String) {
    let folder = project_path(world, "");
    let command = Command::new(env!("CARGO_BIN_EXE_hyway"))
        .args(words.split_whitespace())
        .current_dir(folder)
        .output();
    world.hyway.command = Some(command.expect("the hyway command can be run"));
}

#[then("the hyway command should say")]
fn command_says(world: &mut CoreWorld, step: &Step) {
    let output = world.hyway.command.as_ref().expect("the command was run");
    let said = String::from_utf8_lossy(&output.stdout);
    assert_eq!(said.trim_end_matches('\n'), docstring(step));
}

#[then("the hyway command should warn")]
fn command_warns(world: &mut CoreWorld, step: &Step) {
    let output = world.hyway.command.as_ref().expect("the command was run");
    let said = String::from_utf8_lossy(&output.stdout);
    let warnings = said.lines().filter(|line| line.contains(": warning: "));
    let warnings: Vec<_> = warnings.collect();
    assert_eq!(warnings.join("\n"), docstring(step));
}

#[then("the hyway command should have passed")]
fn command_passed(world: &mut CoreWorld) {
    let output = world.hyway.command.as_ref().expect("the command was run");
    assert_eq!(output.status.code(), Some(0), "{output:?}");
}

#[then("the hyway command should have failed")]
fn command_failed(world: &mut CoreWorld) {
    let output = world.hyway.command.as_ref().expect("the command was run");
    assert_eq!(output.status.code(), Some(1), "{output:?}");
}

#[then(expr = "{string} should read")]
fn file_reads(world: &mut CoreWorld, step: &Step, file: String) {
    let text = fs::read_to_string(project_path(world, &file)).expect("the file can be read");
    assert_eq!(text, docstring(step));
}

#[then(expr = "{string} should not exist")]
fn file_is_missing(world: &mut CoreWorld, file: String) {
    assert!(!project_path(world, &file).exists(), "{file} exists");
}

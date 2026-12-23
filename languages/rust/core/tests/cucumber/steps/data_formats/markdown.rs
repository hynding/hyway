use std::fs;
use std::path::{Path, PathBuf};

use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::data_formats::markdown::{
    markdown_text, parsed_markdown, MarkdownBlock, MarkdownDocument,
};

use super::parsing::docstring;
use crate::world::CoreWorld;

const REPOSITORY: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../..");

fn document(world: &CoreWorld) -> &MarkdownDocument {
    world
        .markdown
        .as_ref()
        .expect("no markdown: add a step that parses some")
}

/// A block as a row of the scenarios' table: kind, line, detail, text.
fn block_row(block: &MarkdownBlock) -> Vec<String> {
    let (kind, line, detail, text) = match block {
        MarkdownBlock::Heading { line, level, text } => {
            ("heading", line, format!("level {level}"), text)
        }
        MarkdownBlock::Paragraph { line, text } => ("paragraph", line, String::new(), text),
        MarkdownBlock::Code {
            line,
            text,
            fence,
            language,
        } => (
            "code",
            line,
            code_detail(fence.as_deref(), language.as_deref()),
            text,
        ),
    };
    vec![kind.to_owned(), line.to_string(), detail, text.clone()]
}

fn code_detail(fence: Option<&str>, language: Option<&str>) -> String {
    let Some(fence) = fence else {
        return "indented".to_owned();
    };
    let words: Vec<&str> = ["fenced", fence].into_iter().chain(language).collect();
    words.join(" ")
}

/// Every file under `folder` whose name ends with `extension`.
fn files_under(folder: &Path, extension: &str) -> Vec<PathBuf> {
    let entries =
        fs::read_dir(folder).unwrap_or_else(|error| panic!("{}: {error}", folder.display()));
    entries
        .map(|entry| entry.expect("a readable folder entry").path())
        .flat_map(|path| {
            if path.is_dir() {
                files_under(&path, extension)
            } else {
                vec![path]
            }
        })
        .filter(|path| path.to_string_lossy().ends_with(extension))
        .collect()
}

#[when("I parse the markdown:")]
fn parse(world: &mut CoreWorld, step: &Step) {
    world.markdown = Some(parsed_markdown(docstring(step)));
}

#[when("I parse the markdown with windows line endings:")]
fn parse_windows(world: &mut CoreWorld, step: &Step) {
    world.markdown = Some(parsed_markdown(&docstring(step).replace('\n', "\r\n")));
}

#[when("I write the markdown:")]
fn write(world: &mut CoreWorld, step: &Step) {
    world.text = markdown_text(&parsed_markdown(docstring(step)));
}

#[then("the markdown blocks should be:")]
fn blocks_should_be(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let rows: Vec<Vec<String>> = document(world).blocks.iter().map(block_row).collect();
    assert_eq!(rows, table.rows[1..]);
}

#[then("the markdown should have no blocks")]
fn should_have_no_blocks(world: &mut CoreWorld) {
    assert_eq!(document(world).blocks, []);
}

#[then("the front matter should be:")]
fn front_matter_should_be(world: &mut CoreWorld, step: &Step) {
    assert_eq!(
        document(world).front_matter.as_deref(),
        Some(docstring(step))
    );
}

#[then("there should be no front matter")]
fn should_have_no_front_matter(world: &mut CoreWorld) {
    assert_eq!(document(world).front_matter, None);
}

// Written Markdown ends with a line break, which a scenario's text leaves out.
#[then("the markdown text should be:")]
fn text_should_be(world: &mut CoreWorld, step: &Step) {
    assert_eq!(world.text, format!("{}\n", docstring(step)));
}

#[then("the markdown text should be empty")]
fn text_should_be_empty(world: &mut CoreWorld) {
    assert_eq!(world.text, "");
}

#[then(expr = "every {string} file under {string} should be written back unchanged")]
fn files_should_be_unchanged(world: &mut CoreWorld, extension: String, folder: String) {
    let files = files_under(&Path::new(REPOSITORY).join(&folder), &extension);
    assert!(!files.is_empty(), "no {extension} files under {folder}");
    for file in files {
        let text = fs::read_to_string(&file).expect("a readable file");
        world.text = markdown_text(&parsed_markdown(&text));
        assert_eq!(world.text, text, "{}", file.display());
    }
}

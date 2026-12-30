use std::fs;
use std::path::{Path, PathBuf};

use hyway_core::hyway::HywayLanguage;

use super::library_exports::{RUST_SOURCES, TYPESCRIPT_LAYERS, TYPESCRIPT_SOURCES};
use super::project::files_under;

const TYPESCRIPT_PACKAGE: &str = "hyway/";
const TYPESCRIPT_INDEX: &str = "index.ts";
const RUST_CRATE: &str = "hyway_core";

/// Whether `index`, the module a folder is reached through, exports something by `line`.
fn is_exported(index: &Path, line: &str) -> bool {
    fs::read_to_string(index).is_ok_and(|text| text.contains(line))
}

/// Whether the `index.ts` of every folder above `folder`, up to its `layer`'s own, exports the one
/// below.
fn is_reached(layer: &Path, folder: &Path) -> bool {
    let below = folder.ancestors().take_while(|below| *below != layer);
    let mut steps = below.map(|below| (below.parent(), below.file_name()));
    steps.all(|step| {
        let (Some(above), Some(name)) = step else {
            return false;
        };
        let line = format!("from \"./{}/index.js\"", name.to_string_lossy());
        is_exported(&above.join(TYPESCRIPT_INDEX), &line)
    })
}

fn typescript_file(root: &Path, module: &str, name: &str) -> Option<PathBuf> {
    let layer = module.strip_prefix(TYPESCRIPT_PACKAGE)?;
    let layer = TYPESCRIPT_LAYERS.iter().find(|other| **other == layer)?;
    let layer = root.join(TYPESCRIPT_SOURCES).join(layer);
    let file_name = format!("{name}.ts");
    let line = format!("from \"./{name}.js\"");
    let mut files = files_under(&layer).ok()?.into_iter();
    let file = files.find(|file| {
        let folder = file.parent();
        file.ends_with(&file_name) && folder.is_some_and(|folder| is_reached(&layer, folder))
    })?;
    is_exported(&file.with_file_name(TYPESCRIPT_INDEX), &line).then_some(file)
}

/// The name of the file a Rust export is in: `grid_point` for `GridPoint`.
fn rust_file_name(name: &str) -> String {
    let mut file_name = String::with_capacity(name.len());
    for character in name.chars() {
        let is_inner = file_name.ends_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit());
        if character.is_ascii_uppercase() && is_inner {
            file_name.push('_');
        }
        file_name.push(character.to_ascii_lowercase());
    }
    file_name
}

fn rust_file(root: &Path, module: &str, name: &str) -> Option<PathBuf> {
    let mut folders = module.split("::");
    if folders.next() != Some(RUST_CRATE) {
        return None;
    }
    let mut folder = root.join(RUST_SOURCES);
    folder.extend(folders);
    let file_name = rust_file_name(name);
    let line = format!("pub use {file_name}::{name};");
    let is_there = is_exported(&folder.join("mod.rs"), &line);
    is_there.then(|| folder.join(format!("{file_name}.rs")))
}

/// The source of the library file that declares the export `name` of a `module`, in the project at
/// `root`: the file named after it, in the folder a Rust module stands for or anywhere a TypeScript
/// layer exports from. `None` when there is none or its folder's `index.ts` or `mod.rs` does not
/// export it.
pub fn export_source(
    root: &Path,
    language: HywayLanguage,
    (module, name): (&str, &str),
) -> Option<String> {
    let file = match language {
        HywayLanguage::TypeScript => typescript_file(root, module, name),
        HywayLanguage::Rust => rust_file(root, module, name),
    };
    fs::read_to_string(file?).ok()
}

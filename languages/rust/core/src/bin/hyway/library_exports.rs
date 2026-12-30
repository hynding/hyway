use std::fs;
use std::path::Path;

use hyway_core::hyway::{HywayLanguage, HywayLibraryExport};

pub const TYPESCRIPT_SOURCES: &str = "languages/typescript/src";
pub const TYPESCRIPT_LAYERS: [&str; 3] = ["core", "web", "node"];
pub const RUST_SOURCES: &str = "languages/rust/core/src";
/// The crate is the core layer.
const RUST_LAYER: &str = "core";

/// What `read` finds in the lines of the file, or nothing when it is not there.
fn read_lines(file: &Path, read: impl Fn(&str) -> Option<&str>) -> Vec<String> {
    let text = fs::read_to_string(file).unwrap_or_default();
    let found = text.lines().filter_map(read);
    found.map(str::to_owned).collect()
}

/// The file an `index.ts` exports from: `getMean` of `export * from "./getMean.js";`, or the `index`
/// of a folder.
fn typescript_export(line: &str) -> Option<&str> {
    let (_, from) = line.strip_prefix("export ")?.split_once("from \"./")?;
    from.strip_suffix(".js\";")
}

/// `text` when it is one word.
fn word(text: &str) -> Option<&str> {
    let is_word = text.chars().all(|c| c.is_ascii_alphanumeric() || c == '_');
    (is_word && !text.is_empty()).then_some(text)
}

/// The module a line of Rust makes public (`pub mod grids;`).
fn rust_module(line: &str) -> Option<&str> {
    word(line.strip_prefix("pub mod ")?.strip_suffix(';')?)
}

/// What a line of Rust exports (`pub use mean::mean;`).
fn rust_export(line: &str) -> Option<&str> {
    let used = line.strip_prefix("pub use ")?.strip_suffix(';')?;
    let (module, name) = used.split_once("::")?;
    word(module).and(word(name))
}

fn typescript_exports(sources: &Path, folder: &str) -> Vec<HywayLibraryExport> {
    let index = sources.join(folder).join("index.ts");
    let paths = read_lines(&index, typescript_export).into_iter();
    let exports = paths.flat_map(|path| match path.strip_suffix("/index") {
        Some(inner) => typescript_exports(sources, &format!("{folder}/{inner}")),
        None => vec![HywayLibraryExport {
            language: HywayLanguage::TypeScript,
            folder: folder.to_owned(),
            name: path,
        }],
    });
    exports.collect()
}

/// The exports of the Rust module `file`, whose own modules are in `source`.
fn rust_exports(file: &Path, source: &Path, folder: &str) -> Vec<HywayLibraryExport> {
    let names = read_lines(file, rust_export).into_iter();
    let own = names.map(|name| HywayLibraryExport {
        language: HywayLanguage::Rust,
        folder: folder.to_owned(),
        name,
    });
    let modules = read_lines(file, rust_module).into_iter();
    let inner = modules.flat_map(|module| {
        let inner = source.join(&module);
        let folder = format!("{folder}/{}", module.replace('_', "-"));
        rust_exports(&inner.join("mod.rs"), &inner, &folder)
    });
    own.chain(inner).collect()
}

/// Everything the libraries of the project at `root` export: in TypeScript what the `index.ts` of a
/// layer reaches, in Rust what the crate's modules make public.
pub fn library_exports(root: &Path) -> Vec<HywayLibraryExport> {
    let typescript = root.join(TYPESCRIPT_SOURCES);
    let rust = root.join(RUST_SOURCES);
    let layers = TYPESCRIPT_LAYERS.iter();
    let mut exports: Vec<_> = layers
        .flat_map(|layer| typescript_exports(&typescript, layer))
        .collect();
    exports.extend(rust_exports(&rust.join("lib.rs"), &rust, RUST_LAYER));
    exports
}

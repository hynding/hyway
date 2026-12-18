//! Writes JSON values as block-style YAML. The algorithm follows js-yaml's dumper (MIT,
//! <https://github.com/nodeca/js-yaml>), and mirrors
//! `languages/typescript/src/core/data-formats/yaml/printing`. Widths count UTF-16 code units,
//! as JavaScript's string lengths do, so both languages fold at the same places.

mod can_be_plain;
mod characters;
mod folded_text;
mod implicit_scalar;
mod scalar_layout;
mod scalar_style;
mod scalar_text;
mod writer;
mod yaml_number_text;

pub(super) use writer::Writer;

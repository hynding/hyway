//! Reads YAML into JSON values. The algorithm follows js-yaml's loader (MIT,
//! <https://github.com/nodeca/js-yaml>), restricted to the core schema, and mirrors
//! `languages/typescript/src/core/data-formats/yaml/parsing`.

mod anchors;
mod block_collections;
mod block_scalar;
mod characters;
mod cursor;
mod directives;
mod double_quoted_scalar;
mod flow_collection;
mod mapping;
mod node;
mod node_name;
mod node_request;
mod parser;
mod plain_scalar;
mod properties;
mod resolved_scalar;
mod single_quoted_scalar;
mod tag;
mod tagged_value;

pub(super) use parser::Parser;

use super::YamlError;

/// What reading part of a document gives: a value, or where and why it failed.
type ParseResult<T> = Result<T, YamlError>;

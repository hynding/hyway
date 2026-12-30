use std::collections::BTreeMap;

use super::Dialect;
use crate::hyway::maps::HywayMap;
use crate::hyway::{HywayItem, HywayLanguage};

/// What a wrapping is checked with: a language, its map, how it declares things, and every wrapping
/// by its phrase.
pub struct CheckedLanguage<'w> {
    pub language: HywayLanguage,
    pub map: HywayMap,
    pub dialect: &'static dyn Dialect,
    pub items: &'w BTreeMap<&'w str, &'w HywayItem>,
}

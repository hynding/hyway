use std::collections::BTreeMap;

use super::Namer;

/// What names each kind of phrase.
#[derive(Debug, Clone)]
pub struct Naming {
    pub function: Namer,
    pub predicate: Namer,
    pub transition: Namer,
    pub creation: Namer,
    pub type_name: Namer,
    pub constant: Namer,
}

/// How one language spells what every game says: the name it gives a phrase, by what the phrase
/// stands for; its types, values and simplest operations; and the phrases that it cannot use as
/// names, with the names to use for them.
#[derive(Debug, Clone)]
pub struct HywayMap {
    pub naming: Naming,
    pub types: BTreeMap<String, String>,
    pub values: BTreeMap<String, String>,
    pub operations: BTreeMap<String, String>,
    pub reserved: BTreeMap<String, String>,
}

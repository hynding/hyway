use super::{filled_template, HywayMap};

/// An operation as the map writes it, with the code of each value it works on. `operation` is one
/// of the keys every map has.
pub fn mapped_operation(map: &HywayMap, operation: &str, codes: &[(&str, &str)]) -> String {
    filled_template(&map.operations[operation], codes)
}

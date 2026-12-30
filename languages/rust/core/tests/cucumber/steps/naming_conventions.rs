use cucumber::then;
use hyway_core::patterns::naming_conventions::{
    camel_case, hyphenated_case, is_camel_cased, is_hyphenated, is_pascal_cased, is_upper_cased,
    pascal_case, upper_case,
};

use crate::world::CoreWorld;

const YES: &str = "yes";

#[then(
    expr = "{string} should be {word} camel cased, {word} pascal cased, {word} hyphenated and {word} upper cased"
)]
fn cased(
    _: &mut CoreWorld,
    name: String,
    camel: String,
    pascal: String,
    hyphenated: String,
    upper: String,
) {
    assert_eq!(
        [
            is_camel_cased(&name),
            is_pascal_cased(&name),
            is_hyphenated(&name),
            is_upper_cased(&name)
        ],
        [camel, pascal, hyphenated, upper].map(|word| word == YES)
    );
}

#[then(expr = "{string} should convert to {string}, {string}, {string} and {string}")]
fn converted(
    _: &mut CoreWorld,
    name: String,
    camel: String,
    pascal: String,
    hyphenated: String,
    upper: String,
) {
    assert_eq!(
        [
            camel_case(&name),
            pascal_case(&name),
            hyphenated_case(&name),
            upper_case(&name)
        ],
        [camel, pascal, hyphenated, upper]
    );
}

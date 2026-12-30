use crate::patterns::naming_conventions::{camel_case, pascal_case};

type Casing = fn(&str) -> String;

const START_END: &str = " + ";
const CASINGS: [(&str, Casing); 4] = [
    ("camelCase", camel_case),
    ("PascalCase", pascal_case),
    ("snake_case", |phrase| phrase.replace(' ', "_")),
    ("UPPER_SNAKE_CASE", |phrase| {
        phrase.to_uppercase().replace(' ', "_")
    }),
];

/// What names a phrase by a map's rule.
#[derive(Debug, Clone)]
pub struct Namer {
    /// What every name starts with: `get`, or nothing.
    start: String,
    casing: Casing,
}

impl Namer {
    /// Reads a casing (`PascalCase`), or how the name starts and a casing for the phrase after it
    /// (`get + PascalCase`). `None` when the rule names no casing.
    pub fn from_rule(rule: &str) -> Option<Self> {
        let (start, name) = rule.split_once(START_END).unwrap_or(("", rule));
        let (_, casing) = CASINGS.iter().find(|(casing, _)| *casing == name)?;
        Some(Self {
            start: start.to_owned(),
            casing: *casing,
        })
    }

    /// The name of `phrase`.
    pub fn name(&self, phrase: &str) -> String {
        format!("{}{}", self.start, (self.casing)(phrase))
    }
}

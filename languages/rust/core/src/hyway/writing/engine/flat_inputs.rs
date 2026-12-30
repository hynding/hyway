use super::{Done, DoneInput, InputKind, ShapeNumber};

/// One value a flat API takes for a host's input.
#[derive(Debug)]
pub struct FlatInput<'d, 'g> {
    /// What it is called there.
    pub name: String,
    /// The input it is of.
    pub given: &'d DoneInput<'g>,
    /// Its place in that input's shape; `None` for a number or a word.
    pub number: Option<&'d ShapeNumber<'g>>,
}

/// What a flat API takes for one thing an engine does: a shape comes as each of its numbers.
pub fn flat_inputs<'d, 'g>(done: &'d Done<'g>) -> Vec<FlatInput<'d, 'g>> {
    let mut flat = Vec::new();
    for given in done.host_inputs() {
        let name = &given.input.name;
        let InputKind::Shape(numbers) = &given.kind else {
            flat.push(FlatInput {
                name: name.clone(),
                given,
                number: None,
            });
            continue;
        };
        flat.extend(numbers.iter().map(|number| FlatInput {
            name: format!("{name} {}", number.path.join(" ")),
            given,
            number: Some(number),
        }));
    }
    flat
}

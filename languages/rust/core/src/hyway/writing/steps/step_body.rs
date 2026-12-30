use super::is_mentioned;

/// One name of the world a step's code may read as a variable.
#[derive(Debug, Clone)]
pub struct WorldName {
    /// The variable's name.
    pub name: String,
    /// How the line that puts a new value in the world starts, where a line may.
    pub start: Option<String>,
    /// The line that makes the variable from the world.
    pub line: String,
}

/// The line that puts the name's value in the world: its place, and the value.
fn put<'b>(body: &'b [String], world: &WorldName) -> Option<(usize, &'b str)> {
    let start = world.start.as_ref()?;
    let mut lines = body.iter().enumerate();
    lines.find_map(|(place, line)| Some((place, line.strip_prefix(start)?)))
}

/// A step's body with a variable for each name of the world its code reads: made first, or right
/// after the line that puts the name's value in the world when the step has one.
pub fn step_body(mut body: Vec<String>, names: &[WorldName]) -> Vec<String> {
    for world in names {
        let put = put(&body, world);
        // A new value made from the one the world holds reads that one first.
        let place = match put {
            Some((place, made)) if is_mentioned(made, &world.name) => Some(place),
            _ => {
                let after = put.map_or(0, |(place, _)| place + 1);
                let rest = body[after..].join("\n");
                is_mentioned(&rest, &world.name).then_some(after)
            }
        };
        if let Some(place) = place {
            body.insert(place, world.line.clone());
        }
    }
    body
}

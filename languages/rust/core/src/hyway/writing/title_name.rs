use crate::patterns::naming_conventions::pascal_case;

/// A game's title as the start of a type's name: `IceSlide`, and `Game2048` for one that starts
/// with a digit, which no type's name can.
pub fn title_name(title: &str) -> String {
    let name = pascal_case(title);
    if name.starts_with(|first: char| first.is_ascii_digit()) {
        format!("Game{name}")
    } else {
        name
    }
}

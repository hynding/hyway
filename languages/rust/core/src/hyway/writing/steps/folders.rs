use crate::hyway::writing::Game;
use crate::patterns::naming_conventions::pascal_case;

/// A title in lowercase, with a `mark` for each run of anything but letters and digits.
pub fn joined_words(title: &str, mark: char) -> String {
    let mut joined = String::with_capacity(title.len());
    let mut is_marked = false;
    for character in title.chars().flat_map(char::to_lowercase) {
        let is_kept = character.is_ascii_lowercase() || character.is_ascii_digit();
        if is_kept {
            joined.push(character);
        } else if !is_marked {
            joined.push(mark);
        }
        is_marked = !is_kept;
    }
    joined
}

/// Where a game's scenarios are kept, from the repository's root: a folder named after its title.
pub fn features_folder(game: &Game) -> String {
    format!("features/games/{}", joined_words(&game.file.title, '-'))
}

/// What the type that holds the scenario state of a game's steps is called: `SnakeWorld`, and
/// `Game2048World` for a title that starts with a digit, which no type's name can.
pub fn world_name(game: &Game) -> String {
    let name = pascal_case(&game.file.title);
    let is_numbered = name.starts_with(|first: char| first.is_ascii_digit());
    let start = if is_numbered { "Game" } else { "" };
    format!("{start}{name}World")
}

use crate::hyway::writing::title_name::title_name;
use crate::hyway::writing::Game;
use crate::hyway::HywayFile;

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

/// Where the scenarios of a topic are kept, from the repository's root: a file named after the topic's
/// title, without the game's.
pub fn feature_path(game: &Game, topic: &HywayFile) -> String {
    let own = topic.title.strip_prefix(&format!("{} ", game.file.title));
    let name = joined_words(own.unwrap_or(&topic.title), '-');
    format!("{}/{name}.feature", features_folder(game))
}

/// What the type that holds the scenario state of a game's steps is called: `SnakeWorld`.
pub fn world_name(game: &Game) -> String {
    format!("{}World", title_name(&game.file.title))
}

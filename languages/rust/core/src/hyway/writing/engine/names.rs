use crate::hyway::writing::title_name::title_name;
use crate::hyway::writing::Game;

/// What the bound Rust class calls a method: its phrase, or the name the map of `bound`, the game as
/// Rust writes it, gives a phrase Rust reserves.
pub fn bound_name(phrase: &str, bound: &Game) -> String {
    let reserved = bound.map.reserved.get(phrase).cloned();
    reserved.unwrap_or_else(|| phrase.replace(' ', "_"))
}

/// What the class JavaScript sees of a game's Rust is called: `SnakeGame`, or `Game2048`.
pub fn game_class_name(game: &Game) -> String {
    let name = title_name(&game.file.title);
    if name.starts_with("Game") {
        name
    } else {
        format!("{name}Game")
    }
}

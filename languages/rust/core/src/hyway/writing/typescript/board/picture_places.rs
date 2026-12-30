use crate::hyway::page::HywayPicture;
use crate::hyway::writing::{found, Game, Written};
use crate::patterns::naming_conventions::{camel_case, hyphenated_case};

/// How a page's code reaches what its `## Pictures` says of one, by the picture's name.
pub fn picture_path(name: &str) -> String {
    format!("PICTURES.{}", camel_case(name))
}

/// Where a page, which is a folder below `ui`, loads a picture from: `snake head` is
/// `snake-head.svg`.
pub fn picture_url(picture: &str) -> String {
    format!("../svg/{}.svg", hyphenated_case(picture))
}

/// A page's picture by its name. Fails for one its `## Pictures` does not have.
pub fn sized_picture<'g>(game: &'g Game, name: &str) -> Written<&'g HywayPicture> {
    let mut pictures = game.pictures.iter().flatten();
    found(pictures.find(|picture| picture.name == name), || {
        format!("\"{name}\" under \"## Pictures\"")
    })
}

use super::{filled_blanks, PictureTable};
use crate::hyway::page::HywayArtwork;

/// What a game's pictures are called: each one with a size, one per row for a family, and the icons.
pub fn picture_names(artwork: &HywayArtwork) -> Vec<String> {
    let mut names = Vec::new();
    for picture in &artwork.pictures {
        let table = PictureTable::read(picture);
        if table.sized_lines().is_some() {
            let rows = table.rows.iter();
            names.extend(rows.map(|values| filled_blanks(&picture.name, values)));
        }
    }
    let icons = artwork.icons.iter();
    names.extend(icons.map(|icon| format!("icon {}", icon.name)));
    names
}

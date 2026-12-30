use std::collections::BTreeMap;

use super::page::{HywayArtwork, HywayArtworkIcon, HywayArtworkPicture};
use super::parsing::parsed_rows;
use super::writing::pictures::{filled_blanks, icon_lines, picture_svg, PictureSize};
use super::{parsed_hyway, HywayError, HywaySources, HywayWrittenFile};
use crate::patterns::naming_conventions::hyphenated_case;

const ICON_SIZE: PictureSize = PictureSize {
    wide: "24",
    high: "24",
    around: "",
};

type Written = Result<Vec<HywayWrittenFile>, HywayError>;

fn picture_file(name: &str, text: String) -> Result<HywayWrittenFile, HywayError> {
    if name.contains('{') {
        let message = format!("hyway cannot name the picture \"{name}\"");
        return Err(HywayError::new(message));
    }
    let path = format!("ui/svg/{}.svg", hyphenated_case(name));
    Ok(HywayWrittenFile { path, text })
}

/// The values of each row of the table a family of pictures starts with; one with none without.
fn rows(table: &[&str]) -> Vec<BTreeMap<String, String>> {
    let rows = parsed_rows(table);
    let Some((names, rows)) = rows.split_first() else {
        return vec![BTreeMap::new()];
    };
    let values = |cells: &Vec<String>| {
        let cells = cells
            .iter()
            .map(String::as_str)
            .chain(std::iter::repeat(""));
        let pairs = names.iter().zip(cells);
        pairs
            .map(|(name, cell)| (name.clone(), cell.to_owned()))
            .collect()
    };
    rows.iter().map(values).collect()
}

/// The files of one picture, or of the family one is; none for one that says no size, which is a
/// part of others.
fn picture_files(artwork: &HywayArtwork, picture: &HywayArtworkPicture) -> Written {
    let lines = picture.lines.iter().map(String::as_str);
    let (table, drawn): (Vec<_>, Vec<_>) = lines.partition(|line| line.starts_with('|'));
    let sized = drawn.split_first();
    let Some((size, lines)) =
        sized.and_then(|(first, rest)| Some((PictureSize::read(first)?, rest)))
    else {
        return Ok(Vec::new());
    };
    let files = rows(&table).into_iter().map(|values| {
        let text = picture_svg(artwork, (&size, lines), &values)?;
        picture_file(&filled_blanks(&picture.name, &values), text)
    });
    files.collect()
}

fn icon_file(
    artwork: &HywayArtwork,
    icon: &HywayArtworkIcon,
) -> Result<HywayWrittenFile, HywayError> {
    let HywayArtworkIcon { name, colour } = icon;
    let lines =
        icon_lines(name).ok_or_else(|| HywayError::new(format!("hyway has no icon \"{name}\"")))?;
    let values = BTreeMap::from([("colour".to_owned(), colour.clone())]);
    let text = picture_svg(artwork, (&ICON_SIZE, lines), &values)?;
    picture_file(&format!("icon {name}"), text)
}

/// The pictures of a game's `ui/svg`, from the file whose items are pictures (`## snake head (&)`):
/// one for each that says how large it is, one per row for a family with a table, and the icons that
/// its `## Icons` asks for. None for a game with no such file. The paths are from the game's folder.
///
/// # Errors
/// A `HywayError` for a line hyway cannot draw, an icon it does not have, and two pictures of one
/// name.
pub fn hyway_picture_files(sources: &HywaySources) -> Written {
    let mut files = Vec::new();
    for text in &sources.topics {
        let Some(artwork) = parsed_hyway(text)?.artwork else {
            continue;
        };
        for picture in &artwork.pictures {
            files.extend(picture_files(&artwork, picture)?);
        }
        for icon in &artwork.icons {
            files.push(icon_file(&artwork, icon)?);
        }
    }
    let mut placed = files.iter().enumerate();
    let twice =
        placed.find(|(place, file)| files[..*place].iter().any(|one| one.path == file.path));
    if let Some((_, HywayWrittenFile { path, .. })) = twice {
        let message = format!("hyway cannot write {path} from two pictures");
        return Err(HywayError::new(message));
    }
    Ok(files)
}

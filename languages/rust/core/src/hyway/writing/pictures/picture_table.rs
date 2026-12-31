use std::collections::BTreeMap;

use super::PictureSize;
use crate::hyway::page::HywayArtworkPicture;
use crate::hyway::parsing::parsed_rows;

/// The lines of a picture, with those of its table apart from those that draw it.
pub struct PictureTable<'p> {
    /// The values of each row of the table a family of pictures starts with; one with none without.
    pub rows: Vec<BTreeMap<String, String>>,
    drawn: Vec<&'p str>,
}

/// The values of each row under the names its table starts with.
fn named_rows(table: &[&str]) -> Vec<BTreeMap<String, String>> {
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

impl<'p> PictureTable<'p> {
    /// The lines of `picture`.
    pub fn read(picture: &'p HywayArtworkPicture) -> Self {
        let lines = picture.lines.iter().map(String::as_str);
        let (table, drawn): (Vec<_>, Vec<_>) = lines.partition(|line| line.starts_with('|'));
        Self {
            rows: named_rows(&table),
            drawn,
        }
    }

    /// The picture's size and the lines that draw it; `None` for one that says no size, which is a
    /// part of others.
    pub fn sized_lines(&self) -> Option<(PictureSize<'p>, &[&'p str])> {
        let (first, rest) = self.drawn.split_first()?;
        Some((PictureSize::read(first)?, rest))
    }
}

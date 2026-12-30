use std::collections::BTreeMap;

use super::{HywayArtworkIcon, HywayArtworkPicture};

/// What a file says of the pictures of a game's `ui/svg/`.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayArtwork {
    /// What its `## Inks` calls what shapes are often said to be: `limb` for
    /// `lined #264653, 7 thick`.
    pub inks: BTreeMap<String, String>,
    /// The icons of hyway's own its `## Icons` asks for.
    pub icons: Vec<HywayArtworkIcon>,
    /// Its pictures, `## tile {value} (&)`.
    pub pictures: Vec<HywayArtworkPicture>,
}

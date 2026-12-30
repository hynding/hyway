use super::HywayPageRowButton;
use crate::hyway::HywayTextPart;

/// What an overlay covers the board with while its choice is one word.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageRow {
    /// The word.
    pub word: String,
    /// The picture over the text, "" for none.
    pub picture: String,
    /// The text.
    pub text: Vec<HywayTextPart>,
    /// A smaller line under the text.
    pub detail: Option<Vec<HywayTextPart>>,
    /// The button under it.
    pub button: Option<HywayPageRowButton>,
}

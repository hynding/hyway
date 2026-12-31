use super::{
    HywayPageAction, HywayPageButton, HywayPageClock, HywayPageGuide, HywayPageKey,
    HywayPageMoving, HywayPageOverlay, HywayPageSetting, HywayPageValue,
};
use crate::hyway::HywayExpression;

/// What a page file's `## Page` says a player sees and does.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayPage {
    /// What the page is called.
    pub title: String,
    /// The values beside the board under their labels.
    pub shows: Vec<HywayPageValue>,
    /// The buttons that have pictures.
    pub buttons: Vec<HywayPageButton>,
    /// The buttons under the board, which have their names.
    pub controls: Vec<HywayPageButton>,
    /// The line that says how the game stands.
    pub message: Option<HywayExpression>,
    /// The options the player may start another game with.
    pub settings: Vec<HywayPageSetting>,
    /// The options the page's address may set, or `settings` alone for all of those.
    pub address: Vec<String>,
    /// The page's own transition that takes in each event once it has played out, "" for none.
    pub step: String,
    /// How many cells show around the board, "" for none.
    pub margin: String,
    /// What each key does.
    pub keys: Vec<HywayPageKey>,
    /// How long pictures slide for.
    pub moving: Option<HywayPageMoving>,
    /// A line under the board, "" for none.
    pub help: String,
    /// When the game ticks.
    pub clock: Option<HywayPageClock>,
    /// What is done when the player looks away.
    pub leaving: Option<HywayPageAction>,
    /// What is done when the player points at a place on the board, which it is handed.
    pub pointing: Option<HywayPageAction>,
    /// What covers the board.
    pub overlay: Option<HywayPageOverlay>,
    /// The cards under the overlay's text.
    pub guide: Option<HywayPageGuide>,
}

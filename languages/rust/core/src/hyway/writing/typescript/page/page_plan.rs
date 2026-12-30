use std::collections::BTreeSet;

use super::page_game::{page_game, Beside};
use super::page_kept::page_kept;
use super::page_view::page_view;
use super::{control_id, PageKept, PageView};
use crate::hyway::page::{HywayDrawing, HywayPage, HywayPageButton};
use crate::hyway::writing::engine::{engine_plan, EnginePlan, Shown};
use crate::hyway::writing::item_kinds::BOARD;
use crate::hyway::writing::sentences::all_sentences;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{HywayField, HywayFile, HywayItem, HywaySentenceKind};

/// The ids a page has, or may have, for parts of its own.
const OWN_IDS: [&str; 11] = [
    "board",
    "stage",
    "answer",
    "settings",
    "settings-problem",
    "overlay",
    "overlay-icon",
    "overlay-text",
    "overlay-guide",
    "overlay-detail",
    "overlay-button",
];

/// A game's page, worked out from its page file.
#[derive(Debug)]
pub struct PagePlan<'g> {
    pub game: &'g Game,
    /// The page file.
    pub file: &'g HywayFile,
    /// What its `## Page` says.
    pub page: &'g HywayPage,
    /// The engine under it.
    pub engine: EnginePlan<'g>,
    /// What the page keeps beside the engine; `None` when it keeps nothing.
    pub kept: Option<PageKept>,
    /// The state it has of its own; `None` when it has none.
    pub view: Option<PageView<'g>>,
    /// The game as the page reads it, in which its board and its own items are written.
    pub shown_game: Game,
    /// The board as an item, whose sentences draw it.
    pub board: HywayItem,
}

/// What the engine works out under the name `question`. Fails when it does not.
pub fn asked<'e>(engine: &'e EnginePlan, question: &str) -> Written<&'e Shown> {
    let mut asked = engine.asked.iter();
    found(asked.find(|shown| shown.name == question), || {
        format!("\"{question}\" among what the engine works out")
    })
}

/// Refuses two labels of a page that come to the same id, and one that comes to that of another
/// part of the page, or to none.
fn refuse_shared_ids(page: &HywayPage) -> Written<()> {
    let shown = page.shows.iter().map(|shown| &shown.label);
    let buttons = page.buttons.iter().chain(&page.controls);
    let mut taken: BTreeSet<String> = OWN_IDS.iter().map(|id| (*id).to_owned()).collect();
    taken.insert(String::new());
    for label in shown.chain(buttons.map(|button| &button.name)) {
        let id = control_id(label);
        if !taken.insert(id.clone()) {
            return Err(refusal(format!(
                "hyway cannot call \"{label}\" \"{id}\" on a page: that is taken"
            )));
        }
    }
    Ok(())
}

impl<'g> PagePlan<'g> {
    /// The game's page, or `None` when none of its files has a `## Page`. Fails for whatever
    /// `engine_plan` and `page_view` fail for, and for two parts of the page with one id.
    pub fn new(game: &'g Game) -> Written<Option<Self>> {
        let mut pages = game.topics.iter();
        let page = pages.find_map(|file| Some((file, file.page.as_ref()?)));
        let Some((file, page)) = page else {
            return Ok(None);
        };
        let engine = engine_plan(game)?;
        refuse_shared_ids(page)?;
        let view = page_view(page, file, &engine)?;
        let kept = match view {
            Some(_) => None,
            None => page_kept(page, file, &engine)?,
        };
        let beside = Beside {
            engine: &engine,
            kept: kept.as_ref(),
            view: view.as_ref(),
        };
        Ok(Some(Self {
            shown_game: page_game(game, file, &beside),
            board: HywayItem {
                phrase: BOARD.to_owned(),
                kind: BOARD.to_owned(),
                sentences: file.board.clone(),
                ..HywayItem::default()
            },
            game,
            file,
            page,
            engine,
            kept,
            view,
        }))
    }

    /// The page's buttons, those with pictures first.
    pub fn buttons(&self) -> impl Iterator<Item = &'g HywayPageButton> {
        self.page.buttons.iter().chain(&self.page.controls)
    }

    /// The page's own options, which the game knows nothing of.
    pub fn view_options(&self) -> &'g [HywayField] {
        self.view.as_ref().map_or(&[], |view| view.options)
    }

    /// Whether the page's address has all that its settings say (`address: settings`).
    pub fn is_settings_address(&self) -> bool {
        !self.page.settings.is_empty() && self.page.address == ["settings"]
    }

    /// Whether the page answers in a line under the board, which a page with a message has.
    pub fn is_answering_below(&self) -> bool {
        let mut controls = self.page.controls.iter();
        self.page.message.is_some() || controls.any(|control| control.answer.is_some())
    }

    /// Whether what `is_said` asks of a picture holds for one on the board.
    pub fn has_picture(&self, is_said: fn(&HywayDrawing) -> bool) -> bool {
        let sentences = all_sentences(&self.file.board).into_iter();
        sentences
            .map(|sentence| &sentence.kind)
            .any(|kind| matches!(kind, HywaySentenceKind::Draw(drawing) if is_said(drawing)))
    }

    /// Whether the page reads the events an action reports.
    pub fn is_reading_events(&self) -> bool {
        let kept = self.kept.as_ref();
        self.view.is_some() || kept.is_some_and(|kept| !kept.event_type.is_empty())
    }
}

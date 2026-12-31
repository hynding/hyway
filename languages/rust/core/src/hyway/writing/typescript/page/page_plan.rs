use std::collections::BTreeSet;

use super::page_game::{page_game, Beside};
use super::page_kept::page_kept;
use super::page_view::page_view;
use super::{control_id, PageKept, PageView};
use crate::hyway::page::{HywayAction, HywayDrawing, HywayPage, HywayPageButton, HywayPagePace};
use crate::hyway::writing::engine::{engine_plan, EnginePlan, Given, Shown};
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

    /// Whether the page reads the events of a game that goes on by itself, at a steady pace. What
    /// was reported then holds until something else is, whatever the player does meanwhile.
    pub fn is_going_on(&self) -> bool {
        let clock = self.page.clock.as_ref();
        clock.is_some_and(|clock| clock.pace == HywayPagePace::Steady) && self.is_reading_events()
    }

    /// Whether what the page keeps holds after the engine does `phrase`, whatever that does: in a
    /// game that goes on by itself, an action that never reports changes nothing of it, unless it
    /// starts another game.
    pub fn is_kept_over(&self, phrase: &str) -> bool {
        let mut does = self.engine.does.iter();
        self.is_going_on()
            && does
                .find(|done| done.name == phrase)
                .is_some_and(|done| done.gives != Given::Events && !done.is_starting())
    }

    /// What the player does by pointing at the board, or by pressing or swiping a picture there.
    pub fn board_actions(&self) -> Vec<&'g HywayAction> {
        let pointing = self.page.pointing.iter().map(|pointing| &pointing.action);
        let sentences = all_sentences(&self.file.board).into_iter();
        let drawn = sentences.filter_map(|sentence| match &sentence.kind {
            HywaySentenceKind::Draw(drawing) => Some([&drawing.pressed, &drawing.swiped]),
            _ => None,
        });
        pointing.chain(drawn.flatten().flatten()).collect()
    }

    /// What the buttons of what covers the board do.
    pub fn overlay_actions(&self) -> Vec<&'g HywayAction> {
        let rows = self.page.overlay.iter().flat_map(|overlay| &overlay.rows);
        rows.filter_map(|row| row.button.as_ref())
            .map(|button| &button.action)
            .collect()
    }
}

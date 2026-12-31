use super::{PagePlan, SNAPSHOT};
use crate::hyway::page::HywayAction;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::typescript::ExpressionWriter;

/// Writes the parts of a game's page, whose values read a snapshot of the game.
pub struct PageWriter<'p> {
    pub(super) plan: &'p PagePlan<'p>,
    pub(super) scope: &'p Scope<'p>,
    pub(super) expressions: ExpressionWriter<'p, 'p>,
}

impl<'p> PageWriter<'p> {
    /// The writer of a page's code in a `scope` of the game as the page reads it.
    pub fn new(plan: &'p PagePlan<'p>, scope: &'p Scope<'p>) -> Self {
        Self {
            plan,
            scope,
            expressions: ExpressionWriter::new(scope, SNAPSHOT, SNAPSHOT),
        }
    }

    /// What the written code calls a snapshot: a `View` where the page has more beside its game's.
    pub(super) fn snapshot_type(&self) -> &'static str {
        if self.plan.kept.is_none() && self.plan.view.is_none() {
            "Snapshot"
        } else {
            "View"
        }
    }

    /// Whether one of `actions` changes what the page keeps.
    fn is_reporting(&self, actions: &[&HywayAction]) -> bool {
        let mut phrases = actions.iter().map(|action| &action.phrase);
        self.plan.kept.is_some() && phrases.any(|phrase| !self.plan.is_kept_over(phrase))
    }

    /// The parameters after the snapshot of a function whose code does `actions` to the game, each
    /// after a comma; none where it does nothing.
    pub(super) fn taken_hands(&self, actions: &[&HywayAction]) -> &'static str {
        if actions.is_empty() {
            ""
        } else if self.plan.view.is_some() {
            ", change: Change"
        } else if self.is_reporting(actions) {
            ", engine: Engine, report: Report"
        } else {
            ", engine: Engine"
        }
    }

    /// What such a function is handed for them.
    pub(super) fn given_hands(&self, actions: &[&HywayAction]) -> &'static str {
        if actions.is_empty() {
            ""
        } else if self.plan.view.is_some() {
            ", change"
        } else if self.is_reporting(actions) {
            ", engine, report"
        } else {
            ", engine"
        }
    }

    /// Whether a swipe from a picture on the board does something.
    pub(super) fn has_swiped_picture(&self) -> bool {
        self.plan.has_picture(|drawing| drawing.swiped.is_some())
    }
}

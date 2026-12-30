use std::collections::BTreeSet;

use super::PageWriter;
use crate::hyway::writing::item_kinds::{
    is_constant, is_creation, is_stateful, is_written_kind, OPTIONS, STATE,
};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::sentences::{all_sentences, field_change};
use crate::hyway::writing::typescript::item_writer::scoped_item_code;
use crate::hyway::writing::typescript::type_blocks::constant_blocks;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::HywayItem;

/// The kinds a page with a state of its own may define beside them: the state and its options.
const STATE_KINDS: [&str; 2] = [STATE, OPTIONS];

impl PageWriter<'_> {
    /// Whether the page may define the item: not one that changes something it does not have.
    fn is_page_item(&self, item: &HywayItem) -> bool {
        if is_stateful(item) || STATE_KINDS.contains(&item.kind.as_str()) {
            return self.plan.view.is_some();
        }
        is_written_kind(item) || is_constant(item)
    }

    /// Refuses a page's transition that changes what is the game's.
    fn refuse_foreign_changes(&self, item: &HywayItem) -> Written<()> {
        let fields = self.plan.view.iter().flat_map(|view| view.fields);
        let own: BTreeSet<&str> = fields.map(|field| field.name.as_str()).collect();
        let sentences = all_sentences(&item.sentences).into_iter();
        let mut changed = sentences.filter_map(|sentence| Some(field_change(sentence)?.0));
        match changed.find(|field| !own.contains(field)) {
            Some(field) => Err(refusal(format!(
                "hyway cannot change \"{field}\" in \"{}\": it is not the page's own",
                item.phrase
            ))),
            None => Ok(()),
        }
    }

    /// What a page file defines for itself, each as its code: its constants, then its functions
    /// and predicates, which read a snapshot where a game's read its state, and the transitions of
    /// a page with a state of its own. Fails for any other kind of item, since a page without one
    /// changes nothing itself, and for a transition that changes what is the game's.
    pub(super) fn item_blocks(&self) -> Written<Vec<String>> {
        let items = &self.plan.file.items;
        if let Some(other) = items.iter().find(|item| !self.is_page_item(item)) {
            return Err(refusal(format!(
                "hyway cannot write \"{}\" in a page, which only works out what it shows",
                other.phrase
            )));
        }
        let written = items
            .iter()
            .filter(|item| is_written_kind(item) && !is_creation(item));
        for item in written.clone() {
            self.refuse_foreign_changes(item)?;
        }
        let mut blocks = constant_blocks(&self.expressions, items)?;
        for item in written {
            let own = HywayItem {
                is_private: true,
                ..item.clone()
            };
            blocks.push(scoped_item_code(&Scope::new(self.scope.game, &own))?);
        }
        Ok(blocks)
    }
}

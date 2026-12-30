use super::{quoted, PageWriter};
use crate::hyway::page::{HywayPageOverlay, HywayPageRow};
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::reference::reference;
use crate::hyway::writing::typescript::board::picture_url;
use crate::hyway::writing::{found, refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayGuardWord, HywayItem};
use crate::patterns::naming_conventions::camel_case;

impl PageWriter<'_> {
    /// Whether the guide shows, worked out before the choice is looked at; none for a page without
    /// one.
    fn has_guide_line(&self) -> Written<Option<String>> {
        let Some(guide) = &self.plan.page.guide else {
            return Ok(None);
        };
        let shown = match &guide.guard {
            Some(guard) => self.expressions.condition(&guard.condition, guard.word)?,
            None => "true".to_owned(),
        };
        Ok(Some(format!("const hasGuide = {shown};")))
    }

    /// What leaves the board uncovered, whatever the choice says: while the overlay's guard does
    /// not hold, and while the page plays something out.
    fn uncovering_lines(&self, overlay: &HywayPageOverlay) -> Written<Vec<String>> {
        let mut lines = Vec::new();
        if self.plan.view.is_some() {
            lines.push("if (snapshot.isPlaying) return null;".to_owned());
        }
        if let Some(guard) = &overlay.guard {
            let opposite = match guard.word {
                HywayGuardWord::When => HywayGuardWord::Unless,
                HywayGuardWord::Unless => HywayGuardWord::When,
            };
            let condition = self.expressions.condition(&guard.condition, opposite)?;
            lines.push(format!("if ({condition}) return null;"));
        }
        Ok(lines)
    }

    /// What a row covers the board with, as an object.
    fn cover(&self, row: &HywayPageRow) -> Written {
        let mut fields = Vec::new();
        if !row.picture.is_empty() {
            fields.push(format!("url: \"{}\"", picture_url(&row.picture)));
        }
        let text = HywayExpression::Text(row.text.clone());
        fields.push(format!("text: {}", self.expressions.value(&text, "")?));
        if self.plan.page.guide.is_some() {
            fields.push("hasGuide".to_owned());
        }
        if let Some(detail) = &row.detail {
            let detail = HywayExpression::Text(detail.clone());
            fields.push(format!("detail: {}", self.expressions.value(&detail, "")?));
        }
        if let Some(button) = &row.button {
            let label = quoted(&button.name);
            let press = self.action_statement(&button.action, &[])?;
            fields.push(format!(
                "button: {{ label: {label}, press: () => {{ {press} }} }}"
            ));
        }
        Ok(format!("{{ {} }}", fields.join(", ")))
    }

    /// What the overlay shows for each word of its choice, of the type `type_name`.
    fn cover_lines(
        &self,
        overlay: &HywayPageOverlay,
        (choice, type_name): (&HywayItem, &str),
    ) -> Written<Vec<String>> {
        let mut lines = Vec::new();
        for row in &overlay.rows {
            let word = &row.word;
            found(
                choice.fields.iter().find(|field| field.name == *word),
                || format!("\"{word}\" among the words of \"{type_name}\""),
            )?;
            let (name, cover) = (camel_case(word), self.cover(row)?);
            lines.push(format!("case \"{name}\": return {cover};"));
        }
        let mut left: Vec<String> = choice
            .fields
            .iter()
            .filter(|field| overlay.rows.iter().all(|row| row.word != field.name))
            .map(|field| format!("case \"{}\":", camel_case(&field.name)))
            .collect();
        if type_names::is_optional(type_name) {
            left.push("case null:".to_owned());
        }
        if !left.is_empty() {
            left.push("return null;".to_owned());
        }
        lines.extend(left);
        Ok(lines)
    }

    /// The function that gives what covers the board, by the words of the choice its table's first
    /// column names; none for a page with no overlay. It takes the engine too where a row has a
    /// button. Fails when the engine shows no such choice, for a word that is not one of its own,
    /// for a button that does what the engine cannot, and for a guide with no overlay.
    pub(super) fn overlay_lines(&self) -> Written<Vec<String>> {
        let page = self.plan.page;
        let Some(overlay) = &page.overlay else {
            if page.guide.is_some() {
                return Err(refusal(
                    "hyway cannot show a guide on a page with no overlay to show it in",
                ));
            }
            return Ok(Vec::new());
        };
        let field = &overlay.field;
        let type_name = reference(self.scope, field).map(|reference| reference.type_name);
        let type_name = type_name.unwrap_or_default();
        let items = &self.scope.game.items;
        let choice = items.get(type_names::present(&type_name));
        let choice = choice.filter(|item| item.kind == CHOICE);
        let choice = found(choice, || format!("the choice \"{field}\" to cover by"))?;
        let covers = self.cover_lines(overlay, (choice, &type_name))?;
        let hands = if overlay.rows.iter().any(|row| row.button.is_some()) {
            format!(", {}", self.taken_hands())
        } else {
            String::new()
        };
        let snapshot = self.snapshot_type();
        let mut lines = vec![
            format!("/** What covers the board, by the {field}. */"),
            format!("function getOverlay(snapshot: {snapshot}{hands}): PageOverlay | null {{"),
        ];
        lines.extend(self.uncovering_lines(overlay)?);
        lines.extend(self.has_guide_line()?);
        lines.push(format!("switch (snapshot.{}) {{", camel_case(field)));
        lines.extend(covers);
        lines.extend(["}".to_owned(), "}".to_owned()]);
        Ok(lines)
    }
}

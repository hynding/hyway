use super::{control_id, PageWriter, SNAPSHOT};
use crate::hyway::named_words::is_named_in;
use crate::hyway::page::HywayPageValue;
use crate::hyway::type_names;
use crate::hyway::writing::engine::ShownKind;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::board::picture_url;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::HywayGuardWord;

/// What a page shows for a number that is not there.
const NOTHING: &str = "–";
const STATUS: &str = "status";

/// The parameter of a function whose code is `code`: the snapshot, when it reads one.
fn taken(code: &str) -> &'static str {
    if is_named_in(code, SNAPSHOT) {
        SNAPSHOT
    } else {
        ""
    }
}

/// An object of `entries`, taken from the snapshot when one of them reads it.
fn snapshot_read(entries: &[String]) -> String {
    let entries = entries.join(", ");
    format!("({}) => ({{ {entries} }})", taken(&entries))
}

impl PageWriter<'_> {
    /// What stands beside the board under one label: a text as it is or a number, a dash for one
    /// that is nothing.
    fn text_entry(&self, shown: &HywayPageValue) -> Written {
        let HywayPageValue { label, source } = shown;
        let value = self.expressions.value(source, "")?;
        let type_name = type_of(self.scope, source)?;
        let id = control_id(label);
        if type_name == type_names::TEXT {
            return Ok(format!("\"{id}\": {value}"));
        }
        if !type_names::is_number(type_names::present(&type_name)) {
            return Err(refusal(format!(
                "hyway cannot show \"{label}\" on a page: it is no number or text"
            )));
        }
        Ok(if type_names::is_optional(&type_name) {
            format!("\"{id}\": {value} === null ? \"{NOTHING}\" : String({value})")
        } else {
            format!("\"{id}\": String({value})")
        })
    }

    /// The pictures that change with the game; the others are in the page itself.
    fn pictures_line(&self) -> Written {
        let mut pictures = Vec::new();
        for button in &self.plan.page.buttons {
            let Some(instead) = &button.instead else {
                continue;
            };
            let condition = &instead.condition;
            let holds = self
                .expressions
                .condition(condition, HywayGuardWord::When)?;
            let id = control_id(&button.name);
            let (other, own) = (
                picture_url(&instead.picture),
                picture_url(&format!("icon {}", button.name)),
            );
            pictures.push(format!("\"{id}-icon\": {holds} ? \"{other}\" : \"{own}\""));
        }
        Ok(format!("getPictures: {},", snapshot_read(&pictures)))
    }

    /// The line that says how the game stands.
    fn message_line(&self) -> Written<Option<String>> {
        let Some(message) = &self.plan.page.message else {
            return Ok(None);
        };
        if type_of(self.scope, message)? != type_names::TEXT {
            return Err(refusal("hyway cannot show a message that is no text"));
        }
        let value = self.expressions.value(message, type_names::TEXT)?;
        Ok(Some(format!("getMessage: ({}) => {value},", taken(&value))))
    }

    /// What a page shows of a snapshot beside its board and what covers it. A game's status is
    /// there for the page's styles. Fails for a value that is no number or text.
    pub(super) fn shown_lines(&self) -> Written<Vec<String>> {
        let shows = self.plan.page.shows.iter();
        let texts: Vec<String> = shows
            .map(|shown| self.text_entry(shown))
            .collect::<Written<_>>()?;
        let mut lines = vec![format!("getTexts: {},", snapshot_read(&texts))];
        lines.push(self.pictures_line()?);
        let mut shows = self.plan.engine.shows.iter();
        if shows.any(|shown| shown.name == STATUS && shown.kind == ShownKind::Choice) {
            lines.push(format!("getStatus: (snapshot) => snapshot.{STATUS},"));
        }
        lines.extend(self.message_line()?);
        Ok(lines)
    }
}

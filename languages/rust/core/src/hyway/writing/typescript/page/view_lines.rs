use super::PageWriter;
use crate::hyway::writing::default_expressions::default_expressions;
use crate::hyway::writing::typescript::doc_lines;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayField};
use crate::patterns::naming_conventions::camel_case;

impl PageWriter<'_> {
    /// The fields of an interface, whose lists are not to be changed.
    fn field_lines(&self, fields: &[HywayField]) -> Vec<String> {
        let mut lines = Vec::new();
        for field in fields {
            let about = field.keys.get("about").map(std::slice::from_ref);
            lines.extend(doc_lines(about.unwrap_or_default(), ""));
            let type_name = self.expressions.handed_type(&field.type_name);
            let name = camel_case(&field.name);
            lines.push(format!("readonly {name}: {type_name};"));
        }
        lines
    }

    /// What the player may choose that the game knows nothing of, and what it is unless they do.
    fn option_lines(&self, options: &[HywayField]) -> Written<Vec<String>> {
        if options.is_empty() {
            return Ok(Vec::new());
        }
        let mut lines = vec![
            "/** What the player may choose that the game knows nothing of. */".to_owned(),
            "interface ViewOptions {".to_owned(),
        ];
        lines.extend(self.field_lines(options));
        lines.extend([
            "}".to_owned(),
            String::new(),
            "const DEFAULT_VIEW_OPTIONS: ViewOptions = {".to_owned(),
        ]);
        for option in options {
            let type_name = type_names::item(&option.type_name);
            let said = default_expressions(option)?;
            let said = said
                .iter()
                .map(|value| self.expressions.value(value, type_name));
            let said = said.collect::<Written<Vec<_>>>()?.join(", ");
            let name = camel_case(&option.name);
            lines.push(if type_names::is_list(&option.type_name) {
                format!("{name}: [{said}],")
            } else {
                format!("{name}: {said},")
            });
        }
        lines.extend(["};".to_owned(), String::new()]);
        Ok(lines)
    }

    /// The state a page has of its own as types, and what plays out what an action reported, above
    /// everything else the page is written as. None for a page without one.
    pub(super) fn view_lines(&self) -> Written<Vec<String>> {
        let Some(view) = &self.plan.view else {
            return Ok(Vec::new());
        };
        let events = self.events_type(view.event_type);
        let own = if view.options.is_empty() {
            ""
        } else {
            ", ViewOptions"
        };
        let mut lines = self.option_lines(view.options)?;
        lines.push(format!(
            "/** What the page is playing out: one event at a time, or a new game as it is dealt. */
interface Playing {{
/** What plays now: one event, or none. */
readonly events: {events};
/** What plays after it. */
readonly waiting: {events};
readonly dealing: boolean;
readonly isPlaying: boolean;
}}

/** The game as the page shows it, with what the page knows beside it. */
interface View extends Snapshot, Playing{own} {{
readonly engine: Engine;"
        ));
        lines.extend(self.field_lines(view.fields));
        let step = camel_case(&view.step.phrase);
        lines.push(format!(
            "}}

/** Puts what a function makes of the page's state in its place. */
type Change = (getNext: (snapshot: View) => View) => void;

/** Plays the first of `events`, with the others waiting for it. */
const getPlaying = (events: {events}): Playing => ({{
events: events.slice(0, 1),
waiting: events.slice(1),
dealing: false,
isPlaying: events.length > 0,
}});

/** Takes in what has played out, and plays what waited for it. */
const playNext = (state: View): View => ({{ ...{step}(state), ...getPlaying(state.waiting) }});"
        ));
        Ok(lines)
    }
}

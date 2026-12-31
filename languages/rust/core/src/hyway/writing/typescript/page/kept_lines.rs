use super::{PageKept, PageWriter};
use crate::patterns::naming_conventions::camel_case;

/// One thing a page keeps, as the written code has it.
struct KeptField {
    name: String,
    type_name: String,
    /// What it is while nothing is kept.
    nothing: &'static str,
}

fn lines(text: &str) -> impl Iterator<Item = String> + '_ {
    text.lines().map(ToOwned::to_owned)
}

impl PageWriter<'_> {
    /// The type of a list of the events a page reads, which it may not change.
    pub(super) fn events_type(&self, event_type: &str) -> String {
        format!("readonly {}[]", self.expressions.type_name(event_type))
    }

    fn kept_fields(&self, kept: &PageKept) -> Vec<KeptField> {
        let mut fields = Vec::new();
        if !kept.event_type.is_empty() {
            fields.push(KeptField {
                name: "events".to_owned(),
                type_name: self.events_type(&kept.event_type),
                nothing: "[]",
            });
        }
        fields.extend(kept.answers.iter().map(|answer| KeptField {
            name: camel_case(&answer.name),
            type_name: self.expressions.type_name(&answer.type_name),
            nothing: "null",
        }));
        fields
    }

    /// What a page keeps from one action to the next as types and a constant, above everything
    /// else the page is written as. None for a page that keeps nothing.
    pub(super) fn kept_lines(&self) -> Vec<String> {
        let Some(kept) = &self.plan.kept else {
            return Vec::new();
        };
        let fields = self.kept_fields(kept);
        let declared = fields
            .iter()
            .map(|field| format!("readonly {}: {};\n", field.name, field.type_name));
        let declared: String = declared.collect();
        let nothing = fields
            .iter()
            .map(|field| format!("{}: {}", field.name, field.nothing));
        let nothing = nothing.collect::<Vec<_>>().join(", ");
        let taken = if kept.event_type.is_empty() {
            String::new()
        } else {
            format!("events?: {}", self.events_type(&kept.event_type))
        };
        lines(&format!(
            "/** What the page keeps from an action or an answer until the next. */
interface Kept {{
{declared}}}

/** The game as the page shows it. */
interface View extends Snapshot, Kept {{}}

/** Puts what an action reported in place of what was kept. */
type Report = ({taken}) => void;

const NOTHING_KEPT: Kept = {{ {nothing} }};"
        ))
        .collect()
    }

    /// The statements at the start of `getPage` that keep things; none for a page that keeps
    /// nothing.
    pub(super) fn keeping_lines(&self) -> Vec<String> {
        let Some(kept) = &self.plan.kept else {
            return Vec::new();
        };
        let report = if kept.event_type.is_empty() {
            "const report: Report = () => { kept = NOTHING_KEPT; };".to_owned()
        } else {
            let reason = if self.plan.is_going_on() {
                "The game goes on by itself: what is kept holds until something else happens."
            } else {
                "An action that reports nothing changed nothing, so what is kept still holds."
            };
            format!(
                "const report: Report = (events) => {{
// {reason}
if (events === undefined) kept = NOTHING_KEPT;
else if (events.length > 0) kept = {{ ...NOTHING_KEPT, events }};
}};"
            )
        };
        let keeping = "let kept = NOTHING_KEPT;
const getView = (): View => ({ ...engine.snapshot(), ...kept });";
        lines(keeping).chain(lines(&report)).collect()
    }
}

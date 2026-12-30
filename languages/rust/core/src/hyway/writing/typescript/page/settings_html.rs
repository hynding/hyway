use super::{digits, escaped_html, PagePlan, SettingField, SettingKind};
use crate::hyway::page::HywayPageSetting;
use crate::hyway::writing::default_expressions::default_expressions;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayExpression, HywayTextPart};
use crate::patterns::naming_conventions::camel_case;

/// The words of a label; a value in it is put there once the page runs.
fn label_words(setting: &HywayPageSetting) -> String {
    let words: String = setting
        .label
        .iter()
        .map(|part| match part {
            HywayTextPart::Words(words) => words.as_str(),
            HywayTextPart::Held(_) => "",
        })
        .collect();
    escaped_html(&words)
}

/// `name` with its first letter as a capital.
pub fn capitalized(name: &str) -> String {
    let mut characters = name.chars();
    let first = characters.next().into_iter();
    first
        .flat_map(char::to_uppercase)
        .chain(characters)
        .collect()
}

/// A box to tick, whose attributes beside its type and its name are `attributes`.
fn tick_box((name, label): (&str, &str), attributes: &str) -> String {
    format!(
        "<label class=\"check\"><input type=\"checkbox\" name=\"{name}\"{attributes} /> <span>{label}</span></label>"
    )
}

impl SettingField<'_> {
    /// Whether the option is `name` by default, or a list with it.
    fn is_default(&self, name: &str) -> Written<bool> {
        let defaults = default_expressions(self.option)?;
        let is_named =
            |value: &HywayExpression| matches!(value, HywayExpression::Name(said) if said == name);
        Ok(defaults.iter().any(is_named))
    }

    /// What says that a box is ticked at first, for one that is while `name` is a default.
    fn checked(&self, name: &str) -> Written<&'static str> {
        Ok(if self.is_default(name)? {
            " checked"
        } else {
            ""
        })
    }

    /// The row of a number, and under one that may be nothing the box that says it is.
    fn number_lines(&self, plan: &PagePlan) -> Written<Vec<String>> {
        let name = camel_case(&self.option.name);
        let range = self.setting.range.as_ref();
        let start = range.and_then(|range| digits(plan.game, &range.from));
        let start = start.ok_or_else(|| {
            let option = &self.setting.option;
            refusal(format!(
                "hyway cannot say where \"{option}\" starts: that is no number of the game's"
            ))
        })?;
        let most = range.and_then(|range| digits(plan.game, &range.to));
        let most = most.map_or_else(String::new, |most| format!(" max=\"{most}\""));
        let checked = self.checked(type_names::NOTHING)?;
        let value = if checked.is_empty() {
            self.option.keys.get("default").map_or("", String::as_str)
        } else {
            start
        };
        let words = label_words(self.setting);
        let mut lines = vec![format!(
            "<label><span>{words}</span> <input type=\"number\" name=\"{name}\" min=\"{start}\"{most} value=\"{value}\" required /></label>"
        )];
        if self.kind == SettingKind::Optional {
            let without = escaped_html(&self.setting.without);
            let attributes = format!(" value=\"none\"{checked}");
            lines.push(tick_box((&name, &without), &attributes));
        }
        Ok(lines)
    }

    /// One box for each word of a choice, under what they are for.
    fn word_lines(&self) -> Written<Vec<String>> {
        let name = camel_case(&self.option.name);
        let mut lines = vec![
            "<fieldset>".to_owned(),
            format!("<legend>{}</legend>", label_words(self.setting)),
        ];
        for word in self.words {
            let checked = self.checked(&word.name)?;
            let label = escaped_html(&capitalized(&word.name));
            let attributes = format!(" value=\"{}\"{checked}", camel_case(&word.name));
            lines.push(tick_box((&name, &label), &attributes));
        }
        lines.push("</fieldset>".to_owned());
        Ok(lines)
    }

    fn lines(&self, plan: &PagePlan) -> Written<Vec<String>> {
        match self.kind {
            SettingKind::Words => self.word_lines(),
            SettingKind::Number | SettingKind::Optional => self.number_lines(plan),
            SettingKind::Box => {
                let name = camel_case(&self.option.name);
                let label = label_words(self.setting);
                Ok(vec![tick_box((&name, &label), self.checked("yes")?)])
            }
        }
    }
}

/// The form the player starts another game with; none for a page without settings. The settings
/// are in the order the page says them, those under one heading together. Fails for whatever
/// `SettingField::new` does, and for a number that starts at what is none.
pub fn settings_html(plan: &PagePlan) -> Written<Vec<String>> {
    let settings = &plan.page.settings;
    if settings.is_empty() {
        return Ok(Vec::new());
    }
    let mut lines =
        vec!["<form id=\"settings\" class=\"settings\" aria-label=\"New game\">".to_owned()];
    for grouped in settings.chunk_by(|left, right| left.group == right.group) {
        let group = &grouped[0].group;
        if !group.is_empty() {
            lines.push("<fieldset>".to_owned());
            lines.push(format!("<legend>{}</legend>", escaped_html(group)));
        }
        for setting in grouped {
            lines.extend(SettingField::new(plan, setting)?.lines(plan)?);
        }
        if !group.is_empty() {
            lines.push("</fieldset>".to_owned());
        }
    }
    lines.extend([
        "<p id=\"settings-problem\" class=\"problem\" role=\"alert\"></p>".to_owned(),
        "<button type=\"submit\">New game</button>".to_owned(),
        "</form>".to_owned(),
    ]);
    Ok(lines)
}

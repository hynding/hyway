use super::PagePlan;
use crate::hyway::page::HywayPageSetting;
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{type_names, HywayField};

/// How a page asks for an option.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SettingKind {
    /// A number in a field.
    Number,
    /// A number that a box beside it says there is none of.
    Optional,
    /// A box for a yes or no.
    Box,
    /// One box for each word of a choice.
    Words,
}

/// What a page asks the player for one option.
#[derive(Debug)]
pub struct SettingField<'g> {
    pub setting: &'g HywayPageSetting,
    pub option: &'g HywayField,
    pub kind: SettingKind,
    /// The words of the choice; none for any other kind.
    pub words: &'g [HywayField],
}

/// The words a list of a choice holds; none for any other type.
fn words<'g>(game: &'g Game, type_name: &str) -> &'g [HywayField] {
    let item = game.items.get(type_names::item(type_name));
    let choice = item.filter(|item| type_names::is_list(type_name) && item.kind == CHOICE);
    choice.map_or(&[], |choice| &choice.fields)
}

fn setting_kind(type_name: &str, words: &[HywayField]) -> Option<SettingKind> {
    if type_name == type_names::YES_OR_NO {
        Some(SettingKind::Box)
    } else if !words.is_empty() {
        Some(SettingKind::Words)
    } else if !type_names::is_number(type_names::present(type_name)) {
        None
    } else if type_names::is_optional(type_name) {
        Some(SettingKind::Optional)
    } else {
        Some(SettingKind::Number)
    }
}

/// What is wrong with what a line says of a setting of this kind; `None` for nothing.
fn problem(setting: &HywayPageSetting, kind: SettingKind) -> Option<&'static str> {
    let is_number = matches!(kind, SettingKind::Number | SettingKind::Optional);
    if is_number && setting.range.is_none() {
        return Some("it does not say from what number to what");
    }
    if !is_number && setting.range.is_some() {
        return Some("it is no number");
    }
    let is_optional = kind == SettingKind::Optional;
    if is_optional && setting.without.is_empty() {
        return Some("it does not say \"or No\"");
    }
    if !is_optional && !setting.without.is_empty() {
        return Some("it is never nothing");
    }
    // Only a field that is one row may come and go.
    let is_row = matches!(kind, SettingKind::Number | SettingKind::Box);
    (setting.shown.is_some() && !is_row).then_some("it is more than one row to show or not")
}

impl<'g> SettingField<'g> {
    /// How the page asks for the option of a setting, which is the game's or the page's own. Fails
    /// for what is no option, for one of a type no field stands for, and for a setting that says of
    /// it what its type cannot be.
    pub fn new(plan: &PagePlan<'g>, setting: &'g HywayPageSetting) -> Written<Self> {
        let name = &setting.option;
        let options = plan.game.options.fields.iter();
        let mut options = options.chain(plan.view_options());
        let option = found(options.find(|option| option.name == *name), || {
            format!("\"{name}\" among the options")
        })?;
        let refused = |problem: &str| {
            refusal(format!(
                "hyway cannot ask for \"{name}\" on a page: {problem}"
            ))
        };
        let words = words(plan.game, &option.type_name);
        let kind = setting_kind(&option.type_name, words)
            .ok_or_else(|| refused(&format!("no field stands for a {}", option.type_name)))?;
        match problem(setting, kind) {
            Some(problem) => Err(refused(problem)),
            None => Ok(Self {
                setting,
                option,
                kind,
                words,
            }),
        }
    }
}

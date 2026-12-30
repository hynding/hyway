use super::{digits, PageWriter, SettingField, SettingKind, DEFAULTS};
use crate::hyway::page::HywayPageSetting;
use crate::hyway::type_names;
use crate::hyway::writing::expressions::held_parts;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::typescript::ExpressionWriter;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{HywayExpression, HywayField, HywayGuardWord};
use crate::patterns::naming_conventions::camel_case;

const SETTINGS: &str = "settings";

/// What reads an option from the form.
fn reading(field: &SettingField) -> String {
    let name = camel_case(&field.option.name);
    let reader = match field.kind {
        SettingKind::Number => "getNumber",
        SettingKind::Optional => "findNumber",
        SettingKind::Box => "isTicked",
        SettingKind::Words => {
            let words = field.words.iter();
            let words = words.map(|word| format!("\"{}\"", camel_case(&word.name)));
            let words = words.collect::<Vec<_>>().join(", ");
            return format!("{name}: form.getTicked(\"{name}\", [{words}]),");
        }
    };
    format!("{name}: form.{reader}(\"{name}\"),")
}

impl PageWriter<'_> {
    /// The most a number may be, where the other settings say so.
    fn most_field(
        &self,
        setting: &HywayPageSetting,
        expressions: &ExpressionWriter,
    ) -> Written<Option<String>> {
        let Some(range) = &setting.range else {
            return Ok(None);
        };
        if digits(self.plan.game, &range.to).is_some() {
            return Ok(None);
        }
        if !type_names::is_number(&type_of(expressions.scope, &range.to)?) {
            let option = &setting.option;
            return Err(refusal(format!(
                "hyway cannot say how far \"{option}\" goes: that is no number"
            )));
        }
        let most = expressions.value(&range.to, "")?;
        Ok(Some(format!("max: {most},")))
    }

    /// What a setting says of itself by the others; none for one that is always the same.
    fn row_lines(&self, setting: &HywayPageSetting, scope: &Scope) -> Written<Vec<String>> {
        let expressions = ExpressionWriter::new(scope, SETTINGS, SETTINGS);
        let mut fields = Vec::new();
        if let Some(shown) = &setting.shown {
            let shown = expressions.condition(shown, HywayGuardWord::When)?;
            fields.push(format!("isShown: {shown},"));
        }
        fields.extend(self.most_field(setting, &expressions)?);
        if !held_parts(&setting.label).is_empty() {
            let label = HywayExpression::Text(setting.label.clone());
            let label = expressions.value(&label, type_names::TEXT)?;
            fields.push(format!("label: {label},"));
        }
        if fields.is_empty() {
            return Ok(Vec::new());
        }
        Ok(vec![
            format!("{}: (form) => {{", camel_case(&setting.option)),
            format!("const {SETTINGS} = readSettings(form);"),
            format!("return {{ {} }};", fields.join(" ")),
            "},".to_owned(),
        ])
    }

    /// What starts another game with what the form says.
    fn start_lines(&self) -> Vec<String> {
        let Some(view) = &self.plan.view else {
            let mut lines = vec!["engine = createEngine(readSettings(form));".to_owned()];
            if self.plan.kept.is_some() {
                lines.push("report();".to_owned());
            }
            return lines;
        };
        let options = if view.options.is_empty() {
            String::new()
        } else {
            format!(", {SETTINGS}")
        };
        let start = camel_case(&view.start.phrase);
        vec![
            format!("const {SETTINGS} = readSettings(form);"),
            format!("view = {start}(createEngine({SETTINGS}){options});"),
        ]
    }

    /// What starts another game with the player's settings, how the ones that depend on others are
    /// shown, and whether the page's address has them; none for a page without settings.
    pub(super) fn setting_lines(&self) -> Written<Vec<String>> {
        let settings = &self.plan.page.settings;
        if settings.is_empty() {
            return Ok(Vec::new());
        }
        // A setting reads the others by the names of their options.
        let mut game = self.scope.game.clone();
        let options = self.plan.game.options.fields.iter();
        let options = options.chain(self.plan.view_options());
        game.state.fields = options.cloned().collect();
        let scope = Scope::of_game(&game);
        let mut rows = Vec::new();
        for setting in settings {
            rows.extend(self.row_lines(setting, &scope)?);
        }
        let mut lines = vec!["settings: {".to_owned(), "apply: (form) => {".to_owned()];
        lines.extend(self.start_lines());
        lines.push("},".to_owned());
        if !rows.is_empty() {
            lines.push("rows: {".to_owned());
            lines.extend(rows);
            lines.push("},".to_owned());
        }
        if self.plan.is_settings_address() {
            lines.push("isInAddress: true,".to_owned());
        }
        lines.push("},".to_owned());
        Ok(lines)
    }

    /// What the options are that no setting is for.
    fn defaults(&self, fields: &[HywayField], defaults: &str) -> Option<String> {
        let settings = &self.plan.page.settings;
        let is_set = |field: &HywayField| settings.iter().any(|set| set.option == field.name);
        (!fields.iter().all(is_set)).then(|| format!("...{defaults},"))
    }

    /// The function that reads the options of a game from the form, those no setting is for as they
    /// are by default; none for a page without settings. Fails for whatever `SettingField::new`
    /// does.
    pub(super) fn setting_reader_lines(&self) -> Written<Vec<String>> {
        let settings = &self.plan.page.settings;
        if settings.is_empty() {
            return Ok(Vec::new());
        }
        let (options, view_options) = (&self.plan.game.options, self.plan.view_options());
        let type_name = self.expressions.type_name(&options.phrase);
        let own = if view_options.is_empty() {
            ""
        } else {
            " & ViewOptions"
        };
        let mut lines = vec![
            "/** What the form asks for. */".to_owned(),
            format!("const readSettings = (form: SettingsForm): {type_name}{own} => ({{"),
        ];
        lines.extend(self.defaults(&options.fields, DEFAULTS));
        lines.extend(self.defaults(view_options, "DEFAULT_VIEW_OPTIONS"));
        for setting in settings {
            lines.push(reading(&SettingField::new(self.plan, setting)?));
        }
        lines.push("});".to_owned());
        Ok(lines)
    }
}

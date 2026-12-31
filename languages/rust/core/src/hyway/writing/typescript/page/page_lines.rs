use super::{control_id, PageView, PageWriter, DEFAULTS};
use crate::hyway::writing::Written;
use crate::patterns::naming_conventions::camel_case;

/// What keeps the state of a page that has one of its own, for the first game's `engine`.
fn view_keeping_lines(view: &PageView, engine: &str) -> [String; 2] {
    let start = camel_case(&view.start.phrase);
    let options = if view.options.is_empty() {
        ""
    } else {
        ", DEFAULT_VIEW_OPTIONS"
    };
    [
        format!("let view = {start}({engine}{options});"),
        "const change: Change = (getNext) => { view = getNext(view); };".to_owned(),
    ]
}

impl PageWriter<'_> {
    fn button_lines(&self) -> Written<Vec<String>> {
        let mut lines = vec!["buttons: {".to_owned()];
        for button in self.plan.buttons() {
            if button.answer.is_none() && button.kept.is_none() && button.played.is_none() {
                let statement = self.action_statement(&button.action, &[])?;
                let id = control_id(&button.name);
                lines.push(format!("\"{id}\": () => {{ {statement} }},"));
            }
        }
        lines.push("},".to_owned());
        Ok(lines)
    }

    fn leaving_line(&self) -> Written<Option<String>> {
        let Some(leaving) = &self.plan.page.leaving else {
            return Ok(None);
        };
        let taken = leaving.guard.as_ref().map_or("", |_| "snapshot");
        let statement = self.guarded_statement(leaving, &[])?;
        Ok(Some(format!("onLeave: ({taken}) => {{ {statement} }},")))
    }

    /// The page's `name` as the function of that name, handed the engine to do something to it.
    fn handed_entry(&self, name: &str) -> String {
        let hands = self.given_hands();
        format!("{name}: (snapshot) => {name}(snapshot, {hands}),")
    }

    /// What gives the page's snapshot, its scene and what covers it, but for what is shown beside
    /// the board, which stands before the last of these.
    fn snapshot_lines(&self) -> Vec<String> {
        let snapshot = if self.plan.view.is_some() {
            "getSnapshot: () => view,"
        } else if self.plan.kept.is_some() {
            "getSnapshot: getView,"
        } else {
            "getSnapshot: () => engine.snapshot(),"
        };
        let mut lines = vec![snapshot.to_owned()];
        lines.push(if self.is_acting_board() {
            self.handed_entry("getScene")
        } else {
            "getScene,".to_owned()
        });
        if self.plan.page.pointing.is_some() || self.has_swiped_picture() {
            lines.push("isBoardSwiped: true,".to_owned());
        }
        lines
    }

    fn overlay_entry(&self) -> Option<String> {
        let overlay = self.plan.page.overlay.as_ref()?;
        let has_button = overlay.rows.iter().any(|row| row.button.is_some());
        Some(if has_button {
            self.handed_entry("getOverlay")
        } else {
            "getOverlay,".to_owned()
        })
    }

    /// The head of the page's function. A page with settings makes the engine of each game itself.
    fn opening_lines(&self) -> Vec<String> {
        let snapshot = self.snapshot_type();
        let view = self.plan.view.as_ref();
        let page = &self.plan.page;
        if page.settings.is_empty() {
            let mut lines = vec![format!(
                "export function getPage(engine: Engine): GamePage<{snapshot}> {{"
            )];
            lines.extend(
                view.into_iter()
                    .flat_map(|v| view_keeping_lines(v, "engine")),
            );
            return lines;
        }
        let options = &self.plan.game.options.phrase;
        let options = self.expressions.type_name(options);
        let mut lines = vec![format!(
            "export function getPage(createEngine: (options: {options}) => Engine): GamePage<{snapshot}> {{"
        )];
        let engine = format!("createEngine({DEFAULTS})");
        match view {
            Some(view) => lines.extend(view_keeping_lines(view, &engine)),
            None => lines.push(format!("let engine = {engine};")),
        }
        lines
    }

    /// The function that gives a game's page: what it shows of a snapshot, and what the player
    /// does.
    pub(super) fn page_lines(&self) -> Written<Vec<String>> {
        let mut lines = vec![
            "/** The game's page over the engine of either language: what it shows, and what a player does. */"
                .to_owned(),
        ];
        lines.extend(self.opening_lines());
        lines.extend(self.keeping_lines());
        lines.push("return {".to_owned());
        lines.extend(self.snapshot_lines());
        lines.extend(self.shown_lines()?);
        lines.extend(self.overlay_entry());
        lines.extend(self.button_lines()?);
        lines.extend(self.question_lines()?);
        lines.extend(self.play_lines()?);
        lines.extend(self.setting_lines()?);
        lines.extend(self.key_lines()?);
        lines.extend(self.clock_lines()?);
        if self.plan.view.is_some() {
            // What plays out by itself on a page with a state of its own.
            lines.push(
                "steps: {\nisPlaying: (snapshot) => snapshot.isPlaying,\nnext: () => { change(playNext); },\n},"
                    .to_owned(),
            );
        }
        lines.extend(self.leaving_line()?);
        lines.extend(["};".to_owned(), "}".to_owned()]);
        Ok(lines)
    }
}

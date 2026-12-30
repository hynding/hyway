use super::{digits, PageWriter};
use crate::hyway::page::{HywayAction, HywayPageClock, HywayPagePace};
use crate::hyway::writing::{refusal, Written};
use crate::hyway::HywayGuardWord;

const MS_PER_SECOND: &str = "1000";

impl PageWriter<'_> {
    /// What the clock runs under, as code; `None` for one that always runs.
    fn running(&self, clock: &HywayPageClock) -> Written<Option<String>> {
        let condition = clock.condition.as_ref();
        condition
            .map(|condition| self.expressions.condition(condition, HywayGuardWord::When))
            .transpose()
    }

    /// A clock that waits after each tick for as long as the game then says.
    fn waiting_lines(&self, clock: &HywayPageClock) -> Written<Vec<String>> {
        let delay = self.expressions.value(&clock.amount, "")?;
        let held = match self.running(clock)? {
            Some(condition) => format!("{condition} ? {delay} : null"),
            None => delay,
        };
        Ok(vec![format!("getDelay: (snapshot) => {held},")])
    }

    /// A clock that ticks so often each second, whatever the page takes to draw.
    fn steady_lines(&self, clock: &HywayPageClock) -> Written<Vec<String>> {
        let Some(digits) = digits(self.plan.game, &clock.amount) else {
            return Err(refusal(
                "hyway cannot tick \"each second\" so often: that is no number of the game's",
            ));
        };
        if self.plan.is_reading_events() {
            return Err(refusal(
                "hyway cannot tick \"each second\" on a page that reads events: one frame may take several ticks",
            ));
        }
        let running = match self.running(clock)? {
            Some(condition) => format!("(snapshot) => {condition}"),
            None => "() => true".to_owned(),
        };
        Ok(vec![
            format!("stepMs: {MS_PER_SECOND} / {digits},"),
            format!("isRunning: {running},"),
        ])
    }

    /// What ticks for the game, among what the page's function returns; none for a page without a
    /// clock. Fails for a steady clock whose pace is no number written out nor a constant of the
    /// game, and for one on a page that reads events, since a frame may take several ticks.
    pub(super) fn clock_lines(&self) -> Written<Vec<String>> {
        let Some(clock) = &self.plan.page.clock else {
            return Ok(Vec::new());
        };
        let mut lines = vec!["clock: {".to_owned()];
        lines.extend(match clock.pace {
            HywayPagePace::Steady => self.steady_lines(clock)?,
            HywayPagePace::Waiting => self.waiting_lines(clock)?,
        });
        let tick = HywayAction {
            phrase: "tick".to_owned(),
            inputs: Vec::new(),
        };
        let tick = self.action_statement(&tick, &[])?;
        lines.push(format!("tick: () => {{ {tick} }},"));
        lines.push("},".to_owned());
        Ok(lines)
    }
}

use super::{digits, PageWriter};
use crate::hyway::page::{HywayAction, HywayPageClock, HywayPagePace};
use crate::hyway::writing::engine::Given;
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
        let running = match self.running(clock)? {
            Some(condition) => format!("(snapshot) => {condition}"),
            None => "() => true".to_owned(),
        };
        Ok(vec![
            format!("stepMs: {MS_PER_SECOND} / {digits},"),
            format!("isRunning: {running},"),
        ])
    }

    /// What a tick does. One frame may take several, and what they all report is then shown at
    /// once.
    fn tick_line(&self) -> Written {
        let tick = HywayAction {
            phrase: "tick".to_owned(),
            inputs: Vec::new(),
        };
        let statement = self.action_statement(&tick, &[])?;
        let is_reporting =
            self.plan.is_going_on() && self.engine_action(&tick.phrase)?.gives == Given::Events;
        Ok(if is_reporting {
            "tickTimes: (times) => { report(Array.from({ length: times }, () => engine.tick()).flat()); },"
                .to_owned()
        } else {
            format!("tick: () => {{ {statement} }},")
        })
    }

    /// What ticks for the game, among what the page's function returns; none for a page without a
    /// clock. Fails for a steady clock whose pace is no number written out nor a constant of the
    /// game.
    pub(super) fn clock_lines(&self) -> Written<Vec<String>> {
        let Some(clock) = &self.plan.page.clock else {
            return Ok(Vec::new());
        };
        let mut lines = vec!["clock: {".to_owned()];
        lines.extend(match clock.pace {
            HywayPagePace::Steady => self.steady_lines(clock)?,
            HywayPagePace::Waiting => self.waiting_lines(clock)?,
        });
        lines.push(self.tick_line()?);
        lines.push("},".to_owned());
        Ok(lines)
    }
}

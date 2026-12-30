/// How the ticks of a page's clock follow each other.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayPagePace {
    /// So many milliseconds pass after each tick.
    Waiting,
    /// It ticks as often each second.
    Steady,
}

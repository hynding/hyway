use std::time::{Duration, Instant};

const ROUNDS: usize = 7;
/// Long enough that a round is not a matter of the clock.
const ROUND: Duration = Duration::from_millis(200);

/// Nanoseconds per call, the middle one of several rounds. `run` makes some calls and
/// returns how many it made.
pub fn nanoseconds(mut run: impl FnMut() -> u32) -> f64 {
    let mut rounds: Vec<f64> = (0..ROUNDS).map(|_| round_nanoseconds(&mut run)).collect();
    rounds.sort_by(f64::total_cmp);
    rounds[ROUNDS / 2]
}

fn round_nanoseconds(run: &mut impl FnMut() -> u32) -> f64 {
    let start = Instant::now();
    let mut calls = 0;
    while start.elapsed() < ROUND {
        calls += run();
    }
    start.elapsed().as_secs_f64() * 1e9 / f64::from(calls)
}

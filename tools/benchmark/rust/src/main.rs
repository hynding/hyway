//! Prints how long the Rust games take, in nanoseconds per call: the same calls as
//! `tools/benchmark/typescript` makes of the TypeScript ones.

mod nanoseconds;
mod runs;

use nanoseconds::nanoseconds;

/// Measures the lines that begin with the first argument; without one, all of them.
fn main() {
    let wanted = std::env::args().nth(1).unwrap_or_default();
    for run in runs::runs() {
        if run.name.starts_with(&wanted) {
            println!("{}: {:.0} ns", run.name, nanoseconds(run.calls));
        }
    }
}

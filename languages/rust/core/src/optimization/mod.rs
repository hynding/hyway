mod rated_state;

/// Small changes, taken more boldly at the start.
pub mod annealing;
/// Steps down a slope.
pub mod descent;
/// Many tries at once that learn from each other.
pub mod populations;
/// Round trips through places, and ways to shorten them.
pub mod tours;

pub use rated_state::RatedState;

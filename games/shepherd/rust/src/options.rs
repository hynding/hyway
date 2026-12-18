use crate::constants::{MAX_PEN_SIZE, MAX_ROUNDS, MAX_SPREAD, MIN_PEN_SIZE, MIN_ROUNDS};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Options {
    /// Critters to sort before the game ends, 1 to 50.
    pub rounds: usize,
    /// Critters in each pen at the start, 2 to 20.
    pub pen_size: usize,
    /// Chance that the next critter is a stray, 0 to 1.
    pub stray_chance: f64,
    /// How far a herd's critters stray from the herd's look in each feature, 0 to 0.3.
    pub spread: f64,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            rounds: 10,
            pen_size: 10,
            stray_chance: 0.25,
            spread: 0.1,
        }
    }
}

impl Options {
    /// Rejects options the game can't run with, in the same order as the TypeScript checks.
    ///
    /// # Panics
    /// With the same messages as the TypeScript `RangeError`s, e.g. "rounds must be between 1 and 50".
    pub fn validate(&self) {
        assert!(
            (MIN_ROUNDS..=MAX_ROUNDS).contains(&self.rounds),
            "rounds must be between {MIN_ROUNDS} and {MAX_ROUNDS}"
        );
        assert!(
            (MIN_PEN_SIZE..=MAX_PEN_SIZE).contains(&self.pen_size),
            "pen size must be between {MIN_PEN_SIZE} and {MAX_PEN_SIZE}"
        );
        assert!(
            (0.0..=1.0).contains(&self.stray_chance),
            "stray chance must be between 0 and 1"
        );
        assert!(
            (0.0..=MAX_SPREAD).contains(&self.spread),
            "spread must be between 0 and {MAX_SPREAD}"
        );
    }
}

use super::Rng;

/// Aims at the middle of a pick's share of `[0, 1)`, clear of both its edges.
const HALF: f64 = 0.5;

/// Generator that makes draws of whole numbers from 0 up to a count (not included) turn out as
/// the given picks, one after another and starting over after the last. For tests.
#[derive(Clone, Debug)]
pub struct ScriptedRng {
    values: Vec<f64>,
    drawn: usize,
}

impl ScriptedRng {
    /// A generator for draws of `count` numbers that gives `picks`.
    ///
    /// # Panics
    /// When there are no picks, with "there must be at least one pick".
    #[must_use]
    #[expect(
        clippy::cast_precision_loss,
        reason = "an f64 holds any count that is drawn from exactly"
    )]
    pub fn new(picks: &[usize], count: usize) -> Self {
        assert!(!picks.is_empty(), "there must be at least one pick");
        let values = picks
            .iter()
            .map(|&pick| (pick as f64 + HALF) / count as f64)
            .collect();
        Self { values, drawn: 0 }
    }
}

impl Rng for ScriptedRng {
    fn next_f64(&mut self) -> f64 {
        let value = self.values[self.drawn % self.values.len()];
        self.drawn += 1;
        value
    }
}

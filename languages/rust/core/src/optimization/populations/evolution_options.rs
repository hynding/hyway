use crate::assertions::{assert_at_least, assert_between};
use crate::math::count_as_number;

/// How a genetic algorithm breeds.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct EvolutionOptions {
    /// Genomes in each generation. Default 50.
    pub population_size: usize,
    /// Generations bred after the first. Default 100.
    pub generation_count: usize,
    /// The best genomes that live on unchanged. Default 2.
    pub elite_count: usize,
    /// Genomes drawn for each parent, of which the best becomes it. Default 3.
    pub tournament_size: usize,
    /// How likely a child is to mutate, from 0 to 1. Default 0.1.
    pub mutation_rate: f64,
}

impl Default for EvolutionOptions {
    fn default() -> Self {
        Self {
            population_size: 50,
            generation_count: 100,
            elite_count: 2,
            tournament_size: 3,
            mutation_rate: 0.1,
        }
    }
}

impl EvolutionOptions {
    /// Panics when an option is outside its range, with the messages of hyway/core.
    pub(super) fn assert_usable(&self) {
        assert_at_least(self.population_size, 1, "population size");
        assert_between(
            count_as_number(self.elite_count),
            (0.0, count_as_number(self.population_size)),
            "elite count",
        );
        assert_at_least(self.tournament_size, 1, "tournament size");
        assert_between(self.mutation_rate, (0.0, 1.0), "mutation rate");
    }
}

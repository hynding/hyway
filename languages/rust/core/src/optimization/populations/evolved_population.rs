use super::{EvolutionOptions, EvolutionProblem};
use crate::data_structures::arrays::random_item;
use crate::math::random::Rng;
use crate::optimization::RatedState;

/// The best of `size` genomes drawn at random, the first drawn of equals.
fn tournament_winner<'a, Genome>(
    population: &'a [RatedState<Genome>],
    size: usize,
    rng: &mut impl Rng,
) -> &'a Genome {
    let winner = (0..size)
        .filter_map(|_| random_item(population, rng))
        .reduce(|best, entrant| {
            if entrant.cost < best.cost {
                entrant
            } else {
                best
            }
        });
    &winner.expect("a tournament has an entrant").state
}

/// A genetic algorithm: breeds generation after generation from the cheaper genomes of the last, and
/// keeps the best as they are. Gives the last generation, the cheapest genome first.
///
/// # Panics
/// When the population or the tournament is empty, the elite is larger than the population, or the
/// mutation rate is not between 0 and 1.
pub fn evolved_population<Genome: Clone, R: Rng>(
    problem: &EvolutionProblem<
        impl Fn(&mut R) -> Genome,
        impl Fn(&Genome) -> f64,
        impl Fn([&Genome; 2], &mut R) -> Genome,
        impl Fn(&Genome, &mut R) -> Genome,
    >,
    options: EvolutionOptions,
    rng: &mut R,
) -> Vec<RatedState<Genome>> {
    options.assert_usable();
    let rated = |state: Genome| RatedState {
        cost: (problem.cost)(&state),
        state,
    };
    let put_in_order = |population: &mut Vec<RatedState<Genome>>| {
        population.sort_by(|first, second| first.cost.total_cmp(&second.cost));
    };
    let mut population: Vec<_> = (0..options.population_size)
        .map(|_| rated((problem.new_genome)(rng)))
        .collect();
    put_in_order(&mut population);
    for _ in 0..options.generation_count {
        let mut next = population[..options.elite_count].to_vec();
        while next.len() < options.population_size {
            let mother = tournament_winner(&population, options.tournament_size, rng);
            let father = tournament_winner(&population, options.tournament_size, rng);
            let mut child = (problem.child)([mother, father], rng);
            if rng.next_f64() < options.mutation_rate {
                child = (problem.mutant)(&child, rng);
            }
            next.push(rated(child));
        }
        put_in_order(&mut next);
        population = next;
    }
    population
}

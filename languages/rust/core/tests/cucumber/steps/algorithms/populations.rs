use cucumber::{then, when};
use hyway_core::data_structures::arrays::random_item;
use hyway_core::math::random::random_boolean;
use hyway_core::optimization::populations::{
    evolved_population, settled_swarm, EvolutionOptions, EvolutionProblem, Swarm, SwarmOptions,
    SwarmProblem,
};
use hyway_core::optimization::RatedState;

use super::descent::is_near;
use super::parsing::{numbers_text, rounded_text, rows_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::{CoreWorld, ScenarioRng};

fn breed(world: &mut CoreWorld, length: usize) -> Vec<RatedState<String>> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = EvolutionOptions::default();
    let options = EvolutionOptions {
        population_size: rows.count("population size", defaults.population_size),
        generation_count: rows.count("generation count", defaults.generation_count),
        elite_count: rows.count("elite count", defaults.elite_count),
        tournament_size: rows.count("tournament size", defaults.tournament_size),
        mutation_rate: rows.number("mutation rate", defaults.mutation_rate),
    };
    let problem = EvolutionProblem {
        new_genome: |rng: &mut ScenarioRng| -> String {
            let genes = (0..length).map(|_| if random_boolean(0.5, rng) { '0' } else { '1' });
            genes.collect()
        },
        cost: |genome: &String| {
            let zeros = genome.bytes().filter(|&gene| gene == b'0').count();
            f64::from(u32::try_from(zeros).expect("a genome is short"))
        },
        child: |[mother, father]: [&String; 2], _: &mut ScenarioRng| {
            format!("{}{}", &mother[..length / 2], &father[length / 2..])
        },
        mutant: |genome: &String, rng: &mut ScenarioRng| {
            let places: Vec<usize> = (0..length).collect();
            let place = *random_item(&places, rng).expect("a genome has genes");
            let turned = if genome.as_bytes()[place] == b'0' {
                '1'
            } else {
                '0'
            };
            format!("{}{turned}{}", &genome[..place], &genome[place + 1..])
        },
    };
    evolved_population(&problem, options, &mut world.machine_learning.rng)
}

fn settle(world: &mut CoreWorld, lows: &str, highs: &str) -> Swarm {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = SwarmOptions::default();
    let options = SwarmOptions {
        particle_count: rows.count("particle count", defaults.particle_count),
        iteration_count: rows.count("iteration count", defaults.iteration_count),
        inertia: rows.number("inertia", defaults.inertia),
        own_pull: rows.number("own pull", defaults.own_pull),
        swarm_pull: rows.number("swarm pull", defaults.swarm_pull),
    };
    let bottom = &world.algorithms.rows[0];
    let problem = SwarmProblem {
        lows: &parse_numbers(lows),
        highs: &parse_numbers(highs),
        cost: |point: &[f64]| {
            let pairs = point.iter().zip(bottom);
            pairs.map(|(value, low)| (value - low).powi(2)).sum::<f64>()
        },
    };
    settled_swarm(&problem, options, &mut world.machine_learning.rng)
}

#[when(expr = "I breed genomes of {int}")]
fn breeding(world: &mut CoreWorld, length: usize) {
    let genomes: Vec<String> = breed(world, length)
        .into_iter()
        .map(|rated| rated.state)
        .collect();
    world.algorithms.keep([
        ("population", genomes.join(" ")),
        ("best", genomes[0].clone()),
    ]);
}

#[then(expr = "the population should be {string}")]
fn population(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("population"), expected);
}

#[then(expr = "the best genome should be {string}")]
fn best_genome(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("best"), expected);
}

#[then(expr = "breeding genomes of {int} should fail with {string}")]
fn breeding_fails(world: &mut CoreWorld, length: usize, message: String) {
    assert_eq!(panic_message(|| breed(world, length)), message);
}

#[when(expr = "I let a swarm settle between {string} and {string}")]
fn swarm(world: &mut CoreWorld, lows: String, highs: String) {
    let Swarm { best, particles } = settle(world, &lows, &highs);
    world.algorithms.keep([
        ("best", numbers_text(&best.state)),
        ("cost", rounded_text(best.cost)),
        (
            "particles",
            rows_text(particles.iter().map(|particle| &particle.point)),
        ),
    ]);
}

#[then(expr = "the swarm's particles should be at {string}")]
fn particles(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("particles"), expected);
}

#[then(expr = "the swarm's best point should be {string} at a cost of {float}")]
fn best_point(world: &mut CoreWorld, point: String, cost: f64) {
    assert_eq!(world.algorithms.result("best"), point);
    assert_eq!(world.algorithms.result("cost"), rounded_text(cost));
}

#[then(expr = "the swarm's best point should be near {string}")]
fn best_point_is_near(world: &mut CoreWorld, point: String) {
    assert!(is_near(world.algorithms.result("best"), &point));
}

#[then(expr = "letting a swarm settle between {string} and {string} should fail with {string}")]
fn swarm_fails(world: &mut CoreWorld, lows: String, highs: String, message: String) {
    assert_eq!(panic_message(|| settle(world, &lows, &highs)), message);
}

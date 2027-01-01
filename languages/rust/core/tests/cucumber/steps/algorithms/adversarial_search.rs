use cucumber::{given, then, when};
use hyway_core::data_formats::json::{parsed_json, JsonValue};
use hyway_core::search::adversarial::{
    alpha_beta_move, minimax_move, monte_carlo_move, AdversarialRules, MonteCarloOptions, RatedMove,
};

use super::parsing::{rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::panic_message;
use crate::world::CoreWorld;

/// A place in a game tree: what each move leads to, or the score of a game that is over.
#[derive(Clone)]
struct Place<'a> {
    tree: &'a JsonValue,
    moves_made: usize,
}

fn moves(place: &Place) -> Vec<usize> {
    match place.tree {
        JsonValue::Array(branches) => (0..branches.len()).collect(),
        _ => Vec::new(),
    }
}

fn next_place<'a>(place: &Place<'a>, next_move: usize) -> Place<'a> {
    let JsonValue::Array(branches) = place.tree else {
        panic!("the game is over");
    };
    Place {
        tree: &branches[next_move],
        moves_made: place.moves_made + 1,
    }
}

fn score(place: &Place) -> f64 {
    match place.tree {
        JsonValue::Number(score) => *score,
        _ => 0.0,
    }
}

fn is_maximizing(place: &Place) -> bool {
    place.moves_made.is_multiple_of(2)
}

type TreeRules<'a> = AdversarialRules<
    fn(&Place<'a>) -> Vec<usize>,
    fn(&Place<'a>, usize) -> Place<'a>,
    fn(&Place<'a>) -> f64,
    fn(&Place<'a>) -> bool,
>;

fn tree_rules<'a>() -> TreeRules<'a> {
    AdversarialRules {
        moves,
        next_state: next_place,
        score,
        is_maximizing,
    }
}

/// Runs `choose` from the start of the scenario's game.
fn choose_move(
    world: &mut CoreWorld,
    choose: impl FnOnce(&mut CoreWorld, &Place) -> RatedMove<usize>,
) -> RatedMove<usize> {
    let tree = parsed_json(&world.text).expect("the game tree is valid json");
    let start = Place {
        tree: &tree,
        moves_made: 0,
    };
    choose(world, &start)
}

fn keep_move(world: &mut CoreWorld, chosen: &RatedMove<usize>) {
    let best = chosen
        .best_move
        .map_or("none".into(), |best| best.to_string());
    world.algorithms.keep([
        ("move", best),
        ("score", rounded_text(chosen.score)),
        ("visit count", chosen.visit_count.to_string()),
    ]);
}

fn choose_by_monte_carlo(world: &mut CoreWorld) -> RatedMove<usize> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = MonteCarloOptions::default();
    let options = MonteCarloOptions {
        playout_count: rows.count("playout count", defaults.playout_count),
        max_playout_moves: rows.count("max playout moves", defaults.max_playout_moves),
        exploration_weight: rows.number("exploration weight", defaults.exploration_weight),
    };
    choose_move(world, |world, start| {
        let rng = &mut world.machine_learning.rng;
        monte_carlo_move(start, (&tree_rules(), options), rng)
    })
}

#[given(expr = "the game tree {string}")]
fn game_tree(world: &mut CoreWorld, tree: String) {
    world.text = tree;
}

#[when(expr = "I look {int} moves ahead by {string}")]
fn look_ahead(world: &mut CoreWorld, depth: usize, search: String) {
    let chosen = choose_move(world, |_, start| match search.as_str() {
        "minimax" => minimax_move(start, depth, &tree_rules()),
        "alpha beta" => alpha_beta_move(start, depth, &tree_rules()),
        other => panic!("unknown search {other:?}"),
    });
    keep_move(world, &chosen);
}

#[when("I choose a move by Monte Carlo search")]
fn monte_carlo(world: &mut CoreWorld) {
    let chosen = choose_by_monte_carlo(world);
    keep_move(world, &chosen);
}

#[then(expr = "the chosen move should be {string}")]
fn chosen_move(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("move"), expected);
}

#[then(expr = "the chosen move should be {string} with a score of {float}")]
fn chosen_move_and_score(world: &mut CoreWorld, expected: String, score: f64) {
    assert_eq!(world.algorithms.result("move"), expected);
    assert_eq!(world.algorithms.result("score"), rounded_text(score));
}

#[then(expr = "the search should have looked at {int} states")]
fn visit_count(world: &mut CoreWorld, expected: usize) {
    assert_eq!(world.algorithms.result("visit count"), expected.to_string());
}

#[then(expr = "choosing a move by Monte Carlo search should fail with {string}")]
fn monte_carlo_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| choose_by_monte_carlo(world)), message);
}

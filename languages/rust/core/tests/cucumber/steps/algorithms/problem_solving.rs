use std::cell::Cell;

use cucumber::{then, when};
use hyway_core::problem_solving::{
    divided_solution, greedy_selection, memoized_solution, DivisionRules, SelectionRules,
};

use super::parsing::{numbers_text, parse_counts};
use crate::steps::machine_learning::parsing::{panic_message, parse_list, parse_numbers};
use crate::world::{join, CoreWorld};

fn merged(first: &[f64], second: &[f64]) -> Vec<f64> {
    let mut merged = Vec::new();
    let mut rest = first;
    for number in second {
        let taken = rest.iter().take_while(|other| *other <= number).count();
        merged.extend(&rest[..taken]);
        merged.push(*number);
        rest = &rest[taken..];
    }
    merged.extend(rest);
    merged
}

fn sorted_by_halves(numbers: Vec<f64>) -> Vec<f64> {
    let rules = DivisionRules {
        parts: |part: &Vec<f64>| {
            if part.len() < 2 {
                return Vec::new();
            }
            let (first, second) = part.split_at(part.len().div_ceil(2));
            vec![first.to_vec(), second.to_vec()]
        },
        solution: |part: &Vec<f64>, halves: Vec<Vec<f64>>| match halves.as_slice() {
            [first, second] => merged(first, second),
            _ => part.clone(),
        },
    };
    divided_solution(&numbers, &rules)
}

fn fewest_coins(coins: &[usize], amount: usize) -> Option<usize> {
    let rules = DivisionRules {
        parts: |rest: &usize| {
            let coins = coins.iter();
            coins.filter_map(|coin| rest.checked_sub(*coin)).collect()
        },
        solution: |rest: &usize, counts: Vec<Option<usize>>| {
            if *rest == 0 {
                return Some(0);
            }
            counts.into_iter().flatten().min().map(|count| count + 1)
        },
    };
    memoized_solution(amount, &rules, |rest| *rest)
}

#[then(expr = "{string} sorted by halves should be {string}")]
fn sorted_by_halves_is(_: &mut CoreWorld, numbers: String, expected: String) {
    let sorted = sorted_by_halves(parse_numbers(&numbers));
    assert_eq!(numbers_text(&sorted), expected);
}

#[then(expr = "the fewest of the coins {string} for {int} should be {string}")]
fn fewest_coins_are(_: &mut CoreWorld, coins: String, amount: usize, expected: String) {
    let count = fewest_coins(&parse_counts(&coins), amount);
    assert_eq!(
        count.map_or("none".into(), |count| count.to_string()),
        expected
    );
}

#[when(expr = "I work out the Fibonacci number {int} by its parts")]
fn work_out_fibonacci(world: &mut CoreWorld, place: u64) {
    let solved_count = Cell::new(0);
    let rules = DivisionRules {
        parts: |part: &u64| {
            if *part < 2 {
                Vec::new()
            } else {
                vec![part - 1, part - 2]
            }
        },
        solution: |part: &u64, solutions: Vec<u64>| {
            solved_count.set(solved_count.get() + 1);
            if *part < 2 {
                *part
            } else {
                solutions.iter().sum()
            }
        },
    };
    let solution = memoized_solution(place, &rules, |part| *part);
    world.algorithms.keep([
        ("solution", solution.to_string()),
        ("solved count", solved_count.get().to_string()),
    ]);
}

#[then(expr = "the solution should be {int}")]
fn solution_is(world: &mut CoreWorld, expected: u64) {
    assert_eq!(world.algorithms.result("solution"), expected.to_string());
}

#[then(expr = "{int} problems should have been solved")]
fn problems_were_solved(world: &mut CoreWorld, expected: u64) {
    let solved_count = world.algorithms.result("solved count");
    assert_eq!(solved_count, expected.to_string());
}

#[then(expr = "a problem that is a part of its own part should fail with {string}")]
fn circular_problem_fails(_: &mut CoreWorld, message: String) {
    let rules = DivisionRules {
        parts: |part: &usize| vec![1 - part],
        solution: |_: &usize, _: Vec<usize>| 0,
    };
    assert_eq!(
        panic_message(|| memoized_solution(0, &rules, |part| *part)),
        message
    );
}

#[then(expr = "the talks that fit of {string} should be {string}")]
fn talks_that_fit_are(_: &mut CoreWorld, talks: String, expected: String) {
    let parse_talk = |text: &String| {
        let (start, end) = text.split_once('-').expect("a talk has a start and an end");
        (parse_numbers(start)[0], parse_numbers(end)[0])
    };
    let talks: Vec<(f64, f64)> = parse_list(&talks).iter().map(parse_talk).collect();
    let rules = SelectionRules {
        cost: |(_, end): &(f64, f64)| *end,
        can_add: |selected: &[(f64, f64)], (start, _): &(f64, f64)| {
            selected.last().is_none_or(|(_, end)| start >= end)
        },
    };
    let selection = greedy_selection(&talks, &rules).into_iter();
    let texts = selection.map(|(start, end)| format!("{start}-{end}"));
    assert_eq!(join(texts), expected);
}

#[then(expr = "the coins {string} taken greedily for {int} should be {string}")]
fn greedy_coins_are(_: &mut CoreWorld, coins: String, amount: usize, expected: String) {
    // As many of each coin as could fit at all.
    let coins = parse_counts(&coins).into_iter();
    let items: Vec<usize> = coins.flat_map(|coin| vec![coin; amount / coin]).collect();
    let rules = SelectionRules {
        cost: |coin: &usize| -f64::from(u32::try_from(*coin).expect("a coin is small")),
        can_add: |selected: &[usize], coin: &usize| selected.iter().sum::<usize>() + coin <= amount,
    };
    assert_eq!(join(greedy_selection(&items, &rules)), expected);
}

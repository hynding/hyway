use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::reasoning::chaining::{
    backward_chaining, forward_chaining, HornRule, Knowledge, Proof,
};
use hyway_core::reasoning::clauses::{refutation, Clause, Satisfiability, SatisfiabilityReason};
use hyway_core::reasoning::planning::{parallel_plan, PlanningAction, PlanningProblem};

use crate::steps::machine_learning::parsing::{panic_message, parse_list};
use crate::world::{join, CoreWorld};

/// The rows of a step's table, below its heading.
fn rows(step: &Step) -> impl Iterator<Item = &Vec<String>> {
    let table = step.table.as_ref().expect("the step needs a table");
    table.rows.iter().skip(1)
}

fn parse_clauses(text: &str) -> Vec<Clause> {
    let clauses = text.split(';').filter(|clause| !clause.is_empty());
    let literal = |part: &str| part.parse().expect("a statement is a whole number");
    clauses
        .map(|clause| clause.split(',').map(literal).collect())
        .collect()
}

fn proof_text(proof: &Proof<String>) -> String {
    let Some(rule) = proof.rule else {
        return proof.fact.clone();
    };
    let reasons: Vec<String> = proof
        .reasons
        .iter()
        .map(|reason| proof_text(reason))
        .collect();
    format!("{} ({rule}: {})", proof.fact, reasons.join(", "))
}

fn refutation_text(clauses: &[Clause]) -> String {
    let Some(steps) = refutation(clauses) else {
        return "none".into();
    };
    let texts: Vec<String> = steps
        .iter()
        .map(|step| {
            let (parent, other_parent) = step.parents;
            format!("[{}] from {parent} and {other_parent}", join(&step.clause))
        })
        .collect();
    texts.join(", ")
}

fn reason_text(reason: SatisfiabilityReason) -> &'static str {
    match reason {
        SatisfiabilityReason::Only => "only",
        SatisfiabilityReason::Pure => "pure",
        SatisfiabilityReason::Guess => "guess",
        SatisfiabilityReason::Turn => "turn",
    }
}

fn find_out(world: &mut CoreWorld, clauses: &[Clause]) {
    let Satisfiability { assignment, steps } = Satisfiability::new(clauses);
    let steps = steps.iter();
    let texts: Vec<String> = steps
        .map(|step| format!("{} {}", reason_text(step.reason), step.literal))
        .collect();
    world.algorithms.keep([
        ("assignment", assignment.map_or("none".into(), join)),
        ("steps", texts.join(", ")),
    ]);
}

#[given(expr = "the facts {string}")]
fn facts(world: &mut CoreWorld, known: String) {
    world.algorithms.facts = parse_list(&known);
}

#[given("the rules")]
fn rules(world: &mut CoreWorld, step: &Step) {
    let rules = rows(step).map(|row| HornRule {
        conditions: parse_list(&row[0]),
        conclusion: row[1].clone(),
    });
    world.algorithms.rules = rules.collect();
}

#[then(expr = "forward chaining should give {string}")]
fn forward_chaining_gives(world: &mut CoreWorld, expected: String) {
    let inferences = forward_chaining(&Knowledge {
        facts: &world.algorithms.facts,
        rules: &world.algorithms.rules,
    });
    let texts: Vec<String> = inferences
        .iter()
        .map(|inference| format!("{} by {}", inference.fact, inference.rule))
        .collect();
    assert_eq!(texts.join(", "), expected);
}

#[then(expr = "the proof of {string} should be {string}")]
fn proof_is(world: &mut CoreWorld, goal: String, expected: String) {
    let knowledge = Knowledge {
        facts: &world.algorithms.facts,
        rules: &world.algorithms.rules,
    };
    let proof = backward_chaining(&goal, &knowledge);
    assert_eq!(
        proof.map_or("none".into(), |proof| proof_text(&proof)),
        expected
    );
}

#[when(expr = "I find out whether {string} can hold")]
fn find_out_whether(world: &mut CoreWorld, clauses: String) {
    find_out(world, &parse_clauses(&clauses));
}

#[given("a clause without statements")]
fn empty_clause(world: &mut CoreWorld) {
    world.algorithms.clauses = vec![Vec::new()];
}

#[then(expr = "the assignment should be {string}")]
fn assignment_is(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("assignment"), expected);
}

#[then(expr = "the steps should be {string}")]
fn steps_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("steps"), expected);
}

#[then(expr = "finding out whether {string} can hold should fail with {string}")]
fn finding_out_fails(world: &mut CoreWorld, clauses: String, message: String) {
    let clauses = parse_clauses(&clauses);
    assert_eq!(panic_message(|| find_out(world, &clauses)), message);
}

#[then(expr = "the refutation of {string} should be {string}")]
fn refutation_is(_: &mut CoreWorld, clauses: String, expected: String) {
    assert_eq!(refutation_text(&parse_clauses(&clauses)), expected);
}

#[then(expr = "refuting {string} should fail with {string}")]
fn refuting_fails(_: &mut CoreWorld, clauses: String, message: String) {
    let clauses = parse_clauses(&clauses);
    assert_eq!(panic_message(|| refutation(&clauses)), message);
}

#[then("the clauses should not hold together, without a step to show it")]
fn clauses_do_not_hold(world: &mut CoreWorld) {
    let clauses = world.algorithms.clauses.clone();
    find_out(world, &clauses);
    assert_eq!(world.algorithms.result("assignment"), "none");
    assert_eq!(refutation_text(&clauses), "");
}

#[given("the actions")]
fn actions(world: &mut CoreWorld, step: &Step) {
    let actions = rows(step).map(|row| PlanningAction {
        conditions: parse_list(&row[0]),
        additions: parse_list(&row[1]),
        removals: parse_list(&row[2]),
    });
    world.algorithms.actions = actions.collect();
}

#[then(expr = "the plan from {string} to {string} should be {string}")]
fn plan_is(world: &mut CoreWorld, start: String, goal: String, expected: String) {
    let steps = parallel_plan(&PlanningProblem {
        start: &parse_list(&start),
        goal: &parse_list(&goal),
        actions: &world.algorithms.actions,
    });
    let plan = steps.map_or("none".into(), |steps| {
        let texts: Vec<String> = steps.iter().map(join).collect();
        texts.join(";")
    });
    assert_eq!(plan, expected);
}

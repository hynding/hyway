use super::DivisionRules;

/// Divide and conquer: solves a problem by way of its parts, and those by way of theirs;
/// `getDividedSolution` in hyway/core. For parts that have nothing to do with each other; where the
/// same ones come up over and over, [`memoized_solution`](super::memoized_solution) solves each only
/// once.
pub fn divided_solution<P, S>(
    problem: &P,
    rules: &DivisionRules<impl Fn(&P) -> Vec<P>, impl Fn(&P, Vec<S>) -> S>,
) -> S {
    let parts = (rules.parts)(problem);
    let solutions = parts.iter().map(|part| divided_solution(part, rules));
    (rules.solution)(problem, solutions.collect())
}

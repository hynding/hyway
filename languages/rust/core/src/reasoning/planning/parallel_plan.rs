use std::collections::{BTreeSet, HashSet};
use std::rc::Rc;

use super::numbered_problem::NumberedProblem;
use super::planning_level::PlanningLevel;
use super::PlanningProblem;

/// The fewest steps from the start to the goal, or `None` when there is no way (Graphplan);
/// `getParallelPlan` in hyway/core. A step is the indices of the actions to do in it, in any order,
/// since none of them undoes what another needs or brings about. Builds a graph of what may hold after
/// each step, then looks back through it from the goal.
#[must_use]
pub fn parallel_plan<F: Ord>(problem: &PlanningProblem<'_, F>) -> Option<Vec<Vec<usize>>> {
    let problem = NumberedProblem::new(problem);
    let first = PlanningLevel::first(&problem);
    let mut graph = PlanningGraph {
        problem: &problem,
        levels: Vec::new(),
        failures: Vec::new(),
    };
    let steps = graph.fewest_steps(first)?;
    Some(steps.iter().map(|step| graph.given_step(step)).collect())
}

/// The levels of a planning graph, and the goals that were found out of reach at each.
struct PlanningGraph<'a> {
    problem: &'a NumberedProblem,
    levels: Vec<Rc<PlanningLevel>>,
    failures: Vec<HashSet<Vec<usize>>>,
}

impl PlanningGraph<'_> {
    /// The indices a step's actions were given by, without those that only keep a fact.
    fn given_step(&self, step: &[usize]) -> Vec<usize> {
        let fact_count = self.problem.fact_count;
        let actions = step
            .iter()
            .filter_map(|action| action.checked_sub(fact_count));
        let mut given: Vec<usize> = actions.collect();
        given.sort_unstable();
        given
    }

    fn add_level(&mut self, level: &Rc<PlanningLevel>) {
        self.levels.push(Rc::clone(level));
        self.failures.push(HashSet::new());
    }

    /// The fewest steps to the goal. Adds levels until two are alike, as all others are.
    fn fewest_steps(&mut self, first: PlanningLevel) -> Option<Vec<Vec<usize>>> {
        let goal = &self.problem.goal;
        let mut level = Rc::new(first);
        loop {
            self.add_level(&level);
            let steps = self.allowed_steps_to(self.levels.len() - 1, goal);
            if steps.is_some() {
                return steps;
            }
            let next = Rc::new(level.next(self.problem));
            if level.is_alike(&next) {
                return self.long_steps(&next);
            }
            level = next;
        }
    }

    /// Steps to the goal when `level` comes over and over from here on.
    fn long_steps(&mut self, level: &Rc<PlanningLevel>) -> Option<Vec<Vec<usize>>> {
        let goal = &self.problem.goal;
        if !level.is_allowing(goal) {
            return None;
        }
        let last = self.levels.len() - 1;
        loop {
            let failure_count = self.failures[last].len();
            self.add_level(level);
            let steps = self.steps_to(self.levels.len() - 1, goal);
            // A longer plan helps only as long as it finds more goals out of reach.
            if steps.is_some() || self.failures[last].len() == failure_count {
                return steps;
            }
        }
    }

    /// The same as `steps_to`, for facts that may clash.
    fn allowed_steps_to(&mut self, index: usize, facts: &[usize]) -> Option<Vec<Vec<usize>>> {
        let is_allowed = self.levels[index].is_allowing(facts);
        is_allowed.then(|| self.steps_to(index, facts)).flatten()
    }

    /// Steps that bring all facts about by a level, each a list of actions.
    fn steps_to(&mut self, index: usize, facts: &[usize]) -> Option<Vec<Vec<usize>>> {
        if index == 0 {
            return Some(Vec::new());
        }
        if self.failures[index].contains(facts) {
            return None;
        }
        let steps = self.steps_with(index, (facts, &mut Vec::new()));
        if steps.is_none() {
            self.failures[index].insert(facts.to_vec());
        }
        steps
    }

    /// Steps that end in one with the chosen actions, and others for the facts still to bring about.
    fn steps_with(
        &mut self,
        index: usize,
        (facts, chosen): (&[usize], &mut Vec<usize>),
    ) -> Option<Vec<Vec<usize>>> {
        let actions = &self.problem.actions;
        let Some((fact, others)) = facts.split_first() else {
            let conditions = chosen
                .iter()
                .flat_map(|&action| &actions[action].conditions);
            let needed: BTreeSet<usize> = conditions.copied().collect();
            let needed: Vec<usize> = needed.into_iter().collect();
            let mut steps = self.steps_to(index - 1, &needed)?;
            steps.push(chosen.clone());
            return Some(steps);
        };
        let mut done = chosen.iter().map(|&action| &actions[action].additions);
        if done.any(|additions| additions.contains(fact)) {
            return self.steps_with(index, (others, chosen));
        }
        let level = Rc::clone(&self.levels[index]);
        for &action in &level.makers[*fact] {
            let mut others_chosen = chosen.iter();
            if others_chosen.any(|&other| level.action_clashes.has(action, other)) {
                continue;
            }
            chosen.push(action);
            let steps = self.steps_with(index, (others, chosen));
            chosen.pop();
            if steps.is_some() {
                return steps;
            }
        }
        None
    }
}

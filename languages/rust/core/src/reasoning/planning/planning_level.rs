use super::clashes::Clashes;
use super::numbered_problem::NumberedProblem;

/// What may hold after some steps, and what can lead there: a level of a planning graph.
#[derive(Clone, Debug)]
pub(super) struct PlanningLevel {
    /// For each fact, the actions that bring it about in the step before; keeping it comes first.
    pub(super) makers: Vec<Vec<usize>>,
    /// The actions that cannot be done together in the step before.
    pub(super) action_clashes: Clashes,
    /// For each fact, whether it may hold.
    can_hold: Vec<bool>,
    /// The facts that cannot hold together: one that cannot hold at all clashes with every other.
    fact_clashes: Clashes,
}

impl PlanningLevel {
    /// What holds before the first step; `getFirstLevel` in hyway/core.
    pub(super) fn first(problem: &NumberedProblem) -> Self {
        let facts = 0..problem.fact_count;
        let can_hold: Vec<bool> = facts.map(|fact| problem.start.contains(&fact)).collect();
        let fact_clashes = Clashes::new(problem.fact_count, |fact, other| {
            !can_hold[fact] || !can_hold[other]
        });
        Self {
            makers: Vec::new(),
            action_clashes: Clashes::new(0, |_, _| false),
            can_hold,
            fact_clashes,
        }
    }

    /// What may hold one step after this; `getNextLevel` in hyway/core.
    pub(super) fn next(&self, problem: &NumberedProblem) -> Self {
        let actions = &problem.actions;
        let conditions = actions.iter().map(|action| &action.conditions);
        let can_be_done: Vec<bool> = conditions.map(|facts| self.is_allowing(facts)).collect();
        let action_clashes = Clashes::new(actions.len(), |action, other| {
            let others = &actions[other].conditions;
            can_be_done[action]
                && can_be_done[other]
                && (problem.rivals.has(action, other)
                    || !self.is_allowing_both(&actions[action].conditions, others))
        });
        let mut makers = vec![Vec::new(); problem.fact_count];
        for (index, action) in actions.iter().enumerate() {
            for &fact in action.additions.iter().filter(|_| can_be_done[index]) {
                makers[fact].push(index);
            }
        }
        let fact_clashes = Clashes::new(problem.fact_count, |fact, other| {
            makers[fact].iter().all(|&action| {
                let mut rivals = makers[other].iter();
                rivals.all(|&rival| action_clashes.has(action, rival))
            })
        });
        Self {
            can_hold: makers.iter().map(|makers| !makers.is_empty()).collect(),
            makers,
            action_clashes,
            fact_clashes,
        }
    }

    /// Whether the facts may all hold together, as far as the level tells; `isLevelAllowing` in
    /// hyway/core.
    pub(super) fn is_allowing(&self, facts: &[usize]) -> bool {
        facts.iter().all(|&fact| self.can_hold[fact]) && self.is_allowing_both(facts, facts)
    }

    /// Whether no fact of one list clashes with one of the other.
    fn is_allowing_both(&self, facts: &[usize], others: &[usize]) -> bool {
        facts.iter().all(|&fact| {
            let mut others = others.iter();
            others.all(|&other| !self.fact_clashes.has(fact, other))
        })
    }

    /// Whether the same facts may hold at another level.
    pub(super) fn is_alike(&self, other: &Self) -> bool {
        self.can_hold == other.can_hold && self.fact_clashes == other.fact_clashes
    }
}

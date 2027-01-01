use super::factor::possible_shares;
use super::{BeliefOptions, FactorGraph};

/// How likely the states of variables are.
#[derive(Clone, Debug, PartialEq)]
pub struct Beliefs {
    /// A row per variable: the chance of each of its states.
    pub probabilities: Vec<Vec<f64>>,
    /// Whether another round would change nothing.
    pub is_settled: bool,
}

impl Beliefs {
    /// Belief propagation: how likely each state of each variable is, from factors that say which
    /// states go together, by passing on what each factor makes of the others; `getBeliefs` in
    /// hyway/core. Exact when the factors form no loop, and mostly close when they do.
    ///
    /// # Panics
    /// When a factor does not fit ("a factor must have a weight for each combination of states"), or
    /// nothing is possible ("the factors rule out every combination of states").
    #[must_use]
    pub fn new(graph: &FactorGraph, options: BeliefOptions) -> Self {
        for factor in &graph.factors {
            factor.assert_fits(&graph.state_counts);
        }
        let mut talk = Talk::new(graph);
        let mut is_settled = false;
        for _ in 0..options.max_rounds {
            is_settled = talk.pass_on() <= options.tolerance;
            if is_settled {
                break;
            }
        }
        let variables = 0..graph.state_counts.len();
        Self {
            probabilities: variables
                .map(|variable| possible_shares(&talk.said(variable, None)))
                .collect(),
            is_settled,
        }
    }
}

/// The place of a factor in the graph, and of a variable in the factor.
type Link = (usize, usize);

/// What the factors say about their variables.
struct Talk<'a> {
    graph: &'a FactorGraph,
    /// The places of every variable in the factors.
    links: Vec<Vec<Link>>,
    /// What each factor says about each of its variables: a chance per state.
    messages: Vec<Vec<Vec<f64>>>,
}

impl<'a> Talk<'a> {
    fn new(graph: &'a FactorGraph) -> Self {
        let mut links = vec![Vec::new(); graph.state_counts.len()];
        for (index, factor) in graph.factors.iter().enumerate() {
            for (place, &variable) in factor.variables.iter().enumerate() {
                links[variable].push((index, place));
            }
        }
        let unknown = |&variable: &usize| vec![1.0; graph.state_counts[variable]];
        let factors = graph.factors.iter();
        let messages = factors.map(|factor| factor.variables.iter().map(unknown).collect());
        Self {
            graph,
            links,
            messages: messages.collect(),
        }
    }

    /// What is said about a variable, all but what came by one link: the product of the chances.
    fn said(&self, variable: usize, except: Option<Link>) -> Vec<f64> {
        let mut chances = vec![1.0; self.graph.state_counts[variable]];
        let links = self.links[variable].iter();
        for &(factor, place) in links.filter(|&&link| Some(link) != except) {
            for (chance, said) in chances.iter_mut().zip(&self.messages[factor][place]) {
                *chance *= said;
            }
        }
        chances
    }

    /// Every factor says what it makes of what the others said. Gives the largest change of a chance.
    fn pass_on(&mut self) -> f64 {
        let factors = self.graph.factors.iter().enumerate();
        let next: Vec<Vec<Vec<f64>>> = factors
            .map(|(index, factor)| {
                let variables = factor.variables.iter().enumerate();
                let incoming: Vec<Vec<f64>> = variables
                    .map(|(place, &variable)| self.said(variable, Some((index, place))))
                    .collect();
                factor.messages(&incoming)
            })
            .collect();
        let before = self.messages.iter().flatten().flatten();
        let pairs = next.iter().flatten().flatten().zip(before);
        let change = pairs.fold(0.0_f64, |most, (chance, known)| {
            most.max((chance - known).abs())
        });
        self.messages = next;
        change
    }
}

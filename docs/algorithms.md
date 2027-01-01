# Algorithms

The search, learning, inference and reasoning algorithms in the libraries: what there is, how they fit together, and what is still to come. Every one is in TypeScript (`hyway/core`) and Rust (`hyway-core`) under matching names (`docs/naming.md`), and one set of scenarios in `features/library/` holds both to the same results.

## How they are made

- **An algorithm knows no problem.** What it works on comes in as rules: the edges that leave a node, the cost of a state, the slope at a point. In TypeScript they are functions on one object, in Rust closures in one struct.
- **Costs go down.** Whatever is optimized has a cost, and lower is better, so annealing, a genetic algorithm, a swarm and an ant colony can be compared on one problem. What they find is a `RatedState`: a state and its cost.
- **Randomness comes in last** (`random: () => number`, `rng: &mut impl Rng`) and is drawn in the same order in both languages, so a scenario's scripted random numbers pin the exact result in each.
- **No callbacks and no hidden clock.** An algorithm that works in rounds takes how many (`iteration count`, `epoch count`, `max steps`) and gives where it stands after them. To watch one work, run it again with the same seed and one round more.
- **Options have defaults**: optional fields in TypeScript, `Default` in Rust, with the same values. An option that makes no sense fails before anything is drawn, with one message in both.

## What there is

| Area | Canonical phrases | Scenarios |
| --- | --- | --- |
| `search/paths` | breadth first search, depth first search, uniform cost search (Dijkstra's algorithm to a goal), greedy best first search, A* search, beam search, iterative deepening search (IDA*), lowest costs (Dijkstra's algorithm to every node), grid path (A* on a grid) | `path-search.feature` |
| `search/adversarial` | minimax move, alpha beta move, Monte Carlo move (tree search with UCT) | `adversarial-search.feature` |
| `optimization/descent` | gradient descent and stochastic gradient descent, both with momentum | `optimization.feature` |
| `optimization/annealing` | simulated annealing (hill climbing when it starts at temperature 0) | `optimization.feature` |
| `optimization/populations` | evolved population (a genetic algorithm), settled swarm (particle swarm optimization) | `optimization.feature` |
| `optimization/tours` | ant colony, nearest neighbour tour, tour length, random reversal (2-opt), order crossover | `tours.feature` |
| `data-structures/queues` | priority queue | `queues.feature` |
| `data-structures/arrays` | weighted index | `tours.feature` |
| `machine-learning` | decision trees, random forests, isolation forests | `decision-trees.feature`, `random-forests.feature`, `isolation-forests.feature` |

## Which one to reach for

- **A way through a graph or grid**: `grid path` on a grid, A* where the cost still to go can be estimated and the estimate is never too high, uniform cost search where it cannot, breadth first search where every step costs the same. Beam and greedy search give up on the cheapest way for a quick one. Iterative deepening looks at nodes many times over but remembers only the way it is on.
- **A game against someone**: alpha–beta pruning where a position can be scored, Monte Carlo tree search where only the end of a game can. Minimax gives the same move as alpha–beta pruning and is there to compare.
- **Numbers to tune**: gradient descent where there is a slope, a swarm where there is none.
- **An order, a plan, a layout**: simulated annealing first, since it needs only a neighbour and a cost; a genetic algorithm where two good answers can be crossed into a better one; an ant colony for round trips.

## Still to come

One section at a time, each in both languages with its scenarios:

1. **Machine learning**: linear and logistic regression, support vector machines, nearest neighbours, naive Bayes, AdaBoost, gradient boosting; k-means, DBSCAN, hierarchical clustering, Apriori, principal components, non-negative matrix factorization; Q-learning, policy gradient, actor–critic and value iteration, with the linear algebra under them.
2. **Statistical and inference methods**: Viterbi, forward–backward and Baum–Welch on hidden Markov models, expectation–maximization for Gaussian mixtures, the Kalman filter, belief propagation, Markov chain Monte Carlo.
3. **Reasoning and planning**: forward and backward chaining, DPLL, resolution, Graphplan.
4. **Neural networks**: dense networks trained by backpropagation, learning vector quantization, growing self-organizing maps, recurrent backpropagation.
5. **Patterns**: divide and conquer, dynamic programming, greedy choice and Bayesian inference as pieces to build with.
6. **Pages that show them** (`tools/algorithms`), served at `/algorithms/` on the site.

## Optimizations put off

What could be faster, and when it is worth doing.

| Cost | When to take it on |
| --- | --- |
| A search asks for the edges of a node as a new list. | When a benchmark shows it: hand out an iterator in Rust, and reuse a list in TypeScript. |
| Alpha–beta pruning remembers no position it has seen. | When a game that uses it reaches one position by many ways: a table of positions, by a key the rules give. |
| An ant weighs every place left at each step. | With more than a few hundred places: weigh the nearest few first. |

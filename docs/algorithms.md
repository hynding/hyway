# Algorithms

The search, learning, inference and reasoning algorithms in the libraries: what there is, how they fit together, and what is still to come. Every one is in TypeScript (`hyway/core`) and Rust (`hyway-core`) under matching names (`docs/naming.md`), and one set of scenarios in `features/library/` holds both to the same results. The [algorithms page](https://hynding.github.io/hyway/algorithms/) (`tools/algorithms`) shows each of them at work in a small world, one step at a time.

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
| `data-structures/arrays` | highest index | `arrays.feature` |
| `math/linear-algebra` | dot product, matrix product, matrix sum, transposed matrix, linear solution, Cholesky factor, symmetric eigenpairs (Jacobi) | `linear-algebra.feature` |
| `math/statistics` | mean, variance, centred values, shares, softmax, log sum, harmonic number | `statistics.feature` |
| `machine-learning` (forests) | decision tree, random forest, isolation forest | `decision-trees.feature`, `random-forests.feature`, `isolation-forests.feature` |
| `machine-learning` (supervised) | linear regression (with a ridge), logistic regression, support vector machine (straight or with a radial kernel), nearest neighbours, naive Bayes (Gaussian), regression tree, AdaBoost, gradient boosting | `supervised-learning.feature` |
| `machine-learning` (unsupervised) | k-means (from k-means++), density clusters (DBSCAN), cluster merges (hierarchical clustering by single, complete or average linkage), frequent item sets and association rules (Apriori), principal components, non-negative factors | `clustering.feature`, `associations.feature`, `components.feature` |
| `machine-learning/reinforcement-learning` | value iteration, Q-learning, policy gradient (REINFORCE), actor–critic, best actions | `reinforcement-learning.feature` |
| `math/random` | random normal (Box–Muller) | `statistics.feature` |
| `inference/hidden-markov-models` | likeliest states (Viterbi), state probabilities (forward–backward), Baum–Welch | `hidden-markov-models.feature` |
| `inference/mixtures` | Gaussian mixture (expectation–maximization), mixture probabilities | `mixtures.feature` |
| `inference/filtering` | filtered estimates (the Kalman filter), and its halves predicted estimate and corrected estimate | `filtering.feature` |
| `inference/factor-graphs` | beliefs (belief propagation: exact without loops, close with them) | `factor-graphs.feature` |
| `inference/markov-chains` | Metropolis samples (Markov chain Monte Carlo) | `markov-chains.feature` |
| `inference/bayes` | posterior (Bayes' theorem) | `bayes.feature` |
| `reasoning/chaining` | forward chaining, backward chaining, on rules with one conclusion each (Horn rules) | `chaining.feature` |
| `reasoning/clauses` | satisfiability (DPLL), refutation (resolution) | `clauses.feature` |
| `reasoning/planning` | parallel plan (Graphplan, on actions as in STRIPS) | `planning.feature` |
| `neural-networks/dense-networks` | dense network, its layer outputs, cost and backpropagation | `neural-networks.feature` |
| `neural-networks/recurrent-networks` | recurrent network, its settled state and recurrent backpropagation (Almeida–Pineda) | `neural-networks.feature` |
| `neural-networks` | trained network: any network that tells its slopes, by stochastic gradient descent | `neural-networks.feature` |
| `neural-networks/vector-quantization` | vector quantization (LVQ) | `self-organization.feature` |
| `neural-networks/growing-maps` | growing map (a growing self-organizing map) | `self-organization.feature` |
| `problem-solving` | divided solution (divide and conquer), memoized solution (dynamic programming), greedy selection | `problem-solving.feature` |
| `math/geometry` | squared distance, Euclidean distance, nearest index, point between | `statistics.feature`, `self-organization.feature` |

Some names stand for a family. Evolutionary computation is the genetic algorithm and the swarm in `optimization/populations`; probabilistic modeling is `inference`, from `posterior` up; A* and Dijkstra's algorithm are in `search/paths`, where planning uses them too.

## Which one to reach for

- **A way through a graph or grid**: `grid path` on a grid, A* where the cost still to go can be estimated and the estimate is never too high, uniform cost search where it cannot, breadth first search where every step costs the same. Beam and greedy search give up on the cheapest way for a quick one. Iterative deepening looks at nodes many times over but remembers only the way it is on.
- **A game against someone**: alpha–beta pruning where a position can be scored, Monte Carlo tree search where only the end of a game can. Minimax gives the same move as alpha–beta pruning and is there to compare.
- **Numbers to tune**: gradient descent where there is a slope, a swarm where there is none.
- **A number to predict**: linear regression when the features add up, with a ridge when they nearly tell the same; gradient boosting when they do not.
- **A label to predict**: naive Bayes or nearest neighbours to start with, since they need no tuning; logistic regression when the chances matter; a support vector machine for two labels with a clear gap; a random forest or AdaBoost when a few features at a time decide.
- **Anything with many examples and no clear shape**: a dense network, after the simpler ones above were tried. Its last layer says what it learns: numbers, a chance each, or one label of many. Vector quantization keeps a few samples' worth of memory and stays easy to look at.
- **Groups nobody named**: k-means when the number of groups is known and they are round, density clusters when neither holds and some samples belong nowhere, cluster merges to see every number of groups at once.
- **A picture of many-sided samples**: a growing map puts alike samples near each other in two dimensions.
- **Fewer numbers per sample**: principal components for any numbers, non-negative factors for amounts that are put together from parts.
- **How to act**: value iteration when the rules of the world are known, Q-learning when it can only be tried out. Policy gradient and actor–critic learn chances instead of values, for when the best way to act is not always the same.
- **What lies behind what is seen**: `posterior` for a few explanations, a hidden Markov model for states that follow one another, the Kalman filter for places and speeds measured a little off, belief propagation for many variables that bear on each other, Markov chain Monte Carlo when only the weight of an answer can be worked out.
- **Groups that overlap**: a Gaussian mixture, when k-means cuts long or tilted clusters in two or a sample may belong to more than one.
- **What follows from rules**: forward chaining for everything at once, backward chaining for one question and the reasons for its answer.
- **What can hold together**: satisfiability for an example, refutation for a proof that there is none. To show that something follows, refute it: add its opposite and find that nothing can hold.
- **What to do**: `parallel plan` when actions are told by what they need and change. When states can be listed and their steps cost something, a search through them is simpler and may be faster.
- **A problem made of smaller ones**: a divided solution when its parts have nothing to do with each other, a memoized one when the same parts come up again. Both take the same rules. A greedy selection when a good first choice never spoils the rest, or a quick answer will do.
- **An order, a layout**: simulated annealing first, since it needs only a neighbour and a cost; a genetic algorithm where two good answers can be crossed into a better one; an ant colony for round trips.

## Adding one

1. Look for it above first: it may be there under another name, or be another one with an option set.
2. Write its scenarios in `features/library/`, tagged for both languages, then the algorithm in each, made as said above, and its wrapping or its line in `languages/hyway/unwrapped.yaml`.
3. Give it a place in the table and, where it is the one to reach for, in the list below it.
4. Show it in a lab of `tools/algorithms`: most often one more method in a lab that is there. The page's scenarios fail while a function of these folders is shown by no lab and has no reason for it.
5. Say below what could be faster and when that is worth doing.

## Still to come

What was asked for is here. These would fit well next, when something needs them: a nearest-neighbour tree (k-d tree), which several of the costs below wait for; bidirectional search; tabu search; a particle filter, for what the Kalman filter's straight rules do not fit; and a genetic algorithm that looks for programs or rules.

## Optimizations put off

What could be faster, and when it is worth doing.

| Cost | When to take it on |
| --- | --- |
| A search asks for the edges of a node as a new list. | When a benchmark shows it: hand out an iterator in Rust, and reuse a list in TypeScript. |
| Alpha–beta pruning remembers no position it has seen. | When a game that uses it reaches one position by many ways: a table of positions, by a key the rules give. |
| An ant weighs every place left at each step. | With more than a few hundred places: weigh the nearest few first. |
| Nearest neighbours looks at every sample for each prediction. | With more than a few thousand samples: a k-d tree, made once. |
| A support vector machine keeps how alike every two samples are, which takes memory by the square of their number. | With more than a few thousand samples: a cache of the rows in use. |
| A tree sorts a node's samples again for each feature. | When a benchmark shows it: sort each feature once, and keep the order on the way down. |
| Cluster merges look for the nearest pair among all pairs at each merge. | With more than a few hundred samples: remember the nearest of each cluster. |
| Density clusters measure the distance to every sample from each. | With the k-d tree of nearest neighbours. |
| A Gaussian mixture works out its parts in turn, each from all samples. | With more than about 20 features: keep the features that vary on their own apart, as an option. |
| Belief propagation passes every message in every round. | When a graph has more than a few hundred factors: only those whose neighbours changed. |
| Satisfiability goes through all clauses again after each statement. | With more than a few hundred statements: watch two statements of each clause, and learn a clause from each guess that fails. |
| A refutation compares each clause with all that were used. | With more than a few thousand clauses: look them up by their statements. |
| Backward chaining goes over a goal again when it failed inside a circle of rules. | When rules go round in many circles at once: settle each circle as a whole. |
| A planning graph tells clashes of every two actions at each level. | With more than a few hundred actions: only those whose conditions changed. |
| A network tells its slopes one sample at a time, into a new list each. | With more than a few thousand weights: a batch at once as a matrix, in lists that are used again. |
| A recurrent network works all its neurons out again each round until none changes. | With more than a few hundred neurons: solve the last rounds as linear equations. |
| A growing map looks at every node for each sample. | With the k-d tree of nearest neighbours. |

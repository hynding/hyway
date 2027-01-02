# Naming across languages

A shared function has one **canonical name**: a short English phrase naming what it returns or checks (`ramped number`, `point in grid`). Each language spells that phrase with its own rules, so a TypeScript name maps to its Rust name mechanically.

## Rules

| Kind | Canonical phrase | TypeScript | Rust |
| --- | --- | --- | --- |
| Function returning a value | `ramped number` | `getRampedNumber` (`get` + PascalCase) | `ramped_number` (snake_case, no `get_`) |
| Predicate | `point in grid` | `isPointInGrid` | `is_point_in_grid` |
| Function that changes its input | `queue direction` | `queueDirection` (verb first, no `get`) | `queue_direction` |
| Type, interface, struct, enum | `grid point` | `GridPoint` | `GridPoint` |
| Constant | `direction deltas` | `DIRECTION_DELTAS` | `DIRECTION_DELTAS` |
| Module / folder | `data structures` | `data-structures/` | `data_structures/` |
| File | one exported item | `getRampedNumber.ts` (same as the export) | `ramped_number.rs` (same as the item) |

- Same words, same order, in every language. Do not add a container suffix in one language only (`...Array`, `...FromArray`, `_vec`).
- Parameters: same names and order in every language (camelCase in TS, snake_case in Rust). Injected randomness is last: `random: () => number` in TS, `rng: &mut impl Rng` in Rust.
- Folder paths match: `languages/typescript/src/core/<area>/...` and `languages/rust/core/src/<area>/...`.
- Names say what, not how: no `helper`, `util`, `data`, `do`, `handle`, `manager`.
- Booleans read as yes/no questions: `isPlaying`, `has_won`.
- A language-specific idiom is fine when the other language has no equivalent (a Rust method `Direction::opposite()` for TS `getOppositeDirection`). List it in the table below.
- Share decisions, not mutation styles. When one language would change its input in place and another would return a copy, the shared function is the pure part (a predicate or a returned value) and each caller applies it in its own idiom. Example: `isDirectionQueueable` decides; TS spreads into a new array, Rust calls `push_back`.
- Cucumber step text uses the canonical phrase (`When I merge the game line`), so one scenario binds in every language.
- The hyway language uses the canonical phrase itself as the name, spaces included (`ramped number`, `tick interval ms`). A wrapping in `languages/hyway/` records the name each language gives the export, and `languages/hyway/maps/<language>.yaml` says how that language names functions, types and constants in written-out code. See "Maps" in `docs/hyway/grammar.md`.

## Current shared names

| Canonical | TypeScript (`hyway/core`) | Rust (`hyway-core`) | Status |
| --- | --- | --- | --- |
| ramped number | `getRampedNumber` | `ramped_number` | matches |
| random integer | `getRandomInteger` | `random_integer` | matches |
| random boolean | `getRandomBoolean` | `random_boolean` | matches |
| random number | `getRandomNumber` | `random_number` | matches |
| positional number | `getPositionalNumber` | `positional_number` | matches |
| euclidean distance | `getEuclideanDistance` | `euclidean_distance` | matches |
| stepped point | `getSteppedPoint` | `stepped_point` | matches |
| open path | `getOpenPath` | `open_path` | matches (`isOpen` / `is_open` is a function the caller gives) |
| visiting directions | `getVisitingDirections` | `visiting_directions` | matches (`getPath` / `path` is a function the caller gives) |
| walk plan, random walk | `WalkPlan`, `getRandomWalk` | `WalkPlan`, `random_walk` | matches (`getPath` / `path` is a function the caller gives) |
| matching points | `getMatchingPoints` | `matching_points` | matches (`isMatch` / `is_match` is a function the caller gives) |
| retried result | `getRetriedResult` | `retried_result` | matches (`getAttempt` / `attempt` is a function the caller gives) |
| directions | `DIRECTIONS` | `Direction::ALL` | idiom |
| direction delta | `DIRECTION_DELTAS[direction]` | `Direction::delta` (a pair) | idiom |
| step graph, shortest steps | `StepGraph`, `getShortestSteps` | `StepGraph`, `shortest_steps` | matches |
| depth first steps, depth first rules | `getDepthFirstSteps`, `DepthFirstRules` | `depth_first_steps`, `DepthFirstRules` | matches (the caller gives the rules as one object or struct) |
| wrapped point | `getWrappedPoint` | `wrapped_point` | matches |
| grid size, grid points | `GridSize`, `getGridPoints` | `GridSize`, `grid_points` | matches |
| grid item, grid neighbour | `getGridItem`, `isGridNeighbour` | `grid_item`, `is_grid_neighbour` | matches |
| replaced grid items, swapped grid items | `getReplacedGridItems`, `getSwappedGridItems` | `replaced_grid_items`, `swapped_grid_items` | matches |
| equal box, equal box points, equal box swap | `hasEqualBox`, `getEqualBoxPoints`, `hasEqualBoxSwap` | `has_equal_box`, `equal_box_points`, `has_equal_box_swap` | matches |
| ring distance | `getRingDistance` | `ring_distance` | matches |
| varied grid plan, random varied grid | `VariedGridPlan`, `getRandomVariedGrid` | `VariedGridPlan`, `random_varied_grid` | matches |
| point in grid | `isPointInGrid` | `is_point_in_grid` | matches |
| grid point | `GridPoint` | `GridPoint` | matches |
| same grid point | `isSameGridPoint` | `==` on `GridPoint` (`PartialEq`) | idiom |
| merged line entry | `MergedLineEntry` | `MergedLineEntry` | matches |
| direction | `Direction` (string union) | `Direction` (enum) | idiom |
| opposite direction | `getOppositeDirection` | `Direction::opposite` | idiom |
| direction degrees | `getDirectionDegrees` | `direction_degrees` | matches |
| merged line | `getMergedLine` | `merged_line` | matches |
| random item | `getRandomItem` | `random_item` | matches |
| shuffled array | `getShuffledArray` | `shuffled_array` | matches |
| sorted items | `getSortedItems` | `sorted_items` | matches (`getPlace` / `place` is a function the caller gives) |
| joined pairs | `getJoinedPairs` | `joined_pairs` | matches (`isJoined` / `is_joined` is a function the caller gives) |
| chunked items, trailing run length | `getChunkedItems`, `getTrailingRunLength` | `chunked_items`, `trailing_run_length` | matches |
| list move, moved items | `ListMove`, `getMovedItems` | `ListMove`, `moved_items` | matches |
| flattened list | `lists.flat()` | `lists.concat()` | idiom (built into both languages) |
| counted items | `getCountedItems` | `(0..count).map(...)` | idiom |
| prepended items | `getPrependedItems` | `VecDeque::push_front` in place | idiom |
| unoccupied indices | `getUnoccupiedIndices` | `unoccupied_indices` | matches |
| random unoccupied index | `getRandomUnoccupiedIndex` | `random_unoccupied_index` | matches |
| direction queueable | `isDirectionQueueable` | `is_direction_queueable` | matches |
| seeded random | `getSeededRandom` (returns a function) | `SeededRng` (struct) | idiom |
| scripted random | `getScriptedRandom` (returns a function) | `ScriptedRng` (struct) | idiom |
| equal run, equal runs | `EqualRun`, `getEqualRuns` | `EqualRun`, `equal_runs` | matches |
| rect | `Rect` | `Rect` | matches |
| rect overlapping | `isRectOverlapping` | `is_rect_overlapping` | matches |
| vector | `Vector` | `Vector` | matches (its numbers may be fractions; `GridPoint` holds whole ones) |
| vector sum, vector difference, vector length | `getVectorSum`, `getVectorDifference`, `getVectorLength` | `vector_sum`, `vector_difference`, `vector_length` | matches |
| scaled vector, limited vector, bounced vector, random vector | `getScaledVector`, `getLimitedVector`, `getBouncedVector`, `getRandomVector` | `scaled_vector`, `limited_vector`, `bounced_vector`, `random_vector` | matches |
| json value, json options | `JsonValue`, `JsonOptions` | `JsonValue` (enum), `JsonOptions` | matches |
| yaml options, yaml error | `YamlOptions`, `YamlError` | `YamlOptions`, `YamlError` | matches; an unlimited line width is `lineWidth: -1` in TS and `line_width: None` in Rust |
| parsed yaml, yaml text | `getParsedYaml`, `getYamlText` | `parsed_yaml`, `yaml_text` | matches (TS throws `YamlError`, Rust returns `Result`) |
| parsed yaml with a type guard | `getParsedYaml(text, isExpected)` returns the guarded type | none | TypeScript only (types) |
| json array, json object, readonly json value | `JsonArray`, `JsonObject`, `ReadonlyJsonValue` (writers accept frozen and `as const` values) | `JsonValue::Array`, `JsonValue::Object`; borrowing `&JsonValue` | idiom |
| json from yaml, yaml from json | `getJsonFromYaml`, `getYamlFromJson` | `json_from_yaml`, `yaml_from_json` | matches |
| markdown document, markdown block | `MarkdownDocument`, `MarkdownBlock` (a union told apart by `kind`) | `MarkdownDocument`, `MarkdownBlock` (enum) | matches |
| parsed markdown, markdown text | `getParsedMarkdown`, `getMarkdownText` | `parsed_markdown`, `markdown_text` | matches (any text is a document, so neither fails) |
| hyway file, hyway item, hyway field, hyway sentence, hyway expression, hyway export, hyway sources, hyway language | `HywayFile`, `HywayItem`, `HywayField`, `HywaySentence`, `HywayExpression`, `HywayExport`, `HywaySources`, `HywayLanguage` | the same names, as structs and enums (TypeScript's unions told apart by `kind` are enums) | matches |
| parsed hyway, hyway feature text, hyway item code, hyway file code | `getParsedHyway`, `getHywayFeatureText`, `getHywayItemCode`, `getHywayFileCode` | `parsed_hyway`, `hyway_feature_text`, `hyway_item_code`, `hyway_file_code` | matches (Rust gives a `Result` with a `HywayError` where TypeScript throws a `RangeError`, with the same message) |
| hyway steps code, hyway parsing code, hyway world code, hyway runner code | `getHywayStepsCode`, `getHywayParsingCode`, `getHywayWorldCode`, `getHywayRunnerCode` | `hyway_steps_code`, `hyway_parsing_code`, `hyway_world_code`, `hyway_runner_code` | matches (errors as above) |
| hyway engine types code, hyway engine code, hyway bindings code | `getHywayEngineTypesCode`, `getHywayEngineCode`, `getHywayBindingsCode` | `hyway_engine_types_code`, `hyway_engine_code`, `hyway_bindings_code` | matches (errors as above) |
| hyway page files, hyway picture files | `getHywayPageFiles`, `getHywayPictureFiles` | `hyway_page_files`, `hyway_picture_files` | matches (errors as above) |
| hyway page, hyway look, hyway artwork and the parts of each | `HywayPage`, `HywayLook`, `HywayArtwork` from `hyway/core` | the same names, from `hyway_core::hyway::page` | matches (TypeScript's inline shapes have names of their own in Rust, such as `HywayArtworkIcon`) |
| hyway game files, hyway wrapping problems, hyway unwrapped problems | `getHywayGameFiles`, `getHywayWrappingProblems`, `getHywayUnwrappedProblems` | `hyway_game_files`, `hyway_wrapping_problems`, `hyway_unwrapped_problems` | matches (errors as above) |
| formatted hyway, formatted hyway game | `getFormattedHyway`, `getFormattedHywayGame` | `formatted_hyway`, `formatted_hyway_game` | matches (errors as above) |
| hyway settings | `HywaySettings`, `getHywaySettings` | `HywaySettings`, `parsed_hyway_settings` | the Rust function says it parses, since a module cannot hold both a type and a function of one name in one-item files |
| hyway warnings; hyway problem | `getHywayWarnings`; `HywayProblem` | `hyway_warnings`; `HywayProblem` | matches (errors as above) |
| hyway game report, hyway outline, hyway glossary, hyway suggestions; hyway heading, hyway suggestion | `getHywayGameReport`, `getHywayOutline`, `getHywayGlossary`, `getHywaySuggestions`; `HywayHeading`, `HywaySuggestion` | none | TypeScript only: what an editor in a page is told |
| parsed json, json text, number text | `JSON.parse`, `JSON.stringify`, `String(number)` | `parsed_json`, `json_text`, `number_text`, `JsonError` | idiom (built into JavaScript) |
| bootstrap sample, random subset | `getBootstrapSample`, `getRandomSubset` | `bootstrap_sample`, `random_subset` | matches (one random number per pick, so scripted randoms pick the same items) |
| most frequent index | `getMostFrequentIndex` | `most_frequent_index` | matches (an index, so a `null` item is not confused with no result) |
| mean, variance, centred values, shares, softmax, log sum, harmonic number | `getMean`, `getVariance`, `getCentredValues`, `getShares`, `getSoftmax`, `getLogSum`, `getHarmonicNumber` | `mean`, `variance`, `centred_values`, `shares`, `softmax`, `log_sum`, `harmonic_number` (in `math::statistics`) | matches |
| highest index | `getHighestIndex` | `highest_index` | matches |
| squared distance, nearest index, point between | `getSquaredDistance`, `getNearestIndex`, `getPointBetween` | `squared_distance`, `nearest_index`, `point_between` (in `math::geometry`) | matches |
| dot product, matrix product, matrix sum, transposed matrix, linear solution, Cholesky factor, symmetric eigenpairs | `getDotProduct`, `getMatrixProduct`, `getMatrixSum`, `getTransposedMatrix`, `getLinearSolution`, `getCholeskyFactor`, `getSymmetricEigenpairs` | `dot_product`, `matrix_product`, `matrix_sum`, `transposed_matrix`, `linear_solution`, `cholesky_factor`, `symmetric_eigenpairs` (in `math::linear_algebra`) | matches; a matrix is `Matrix` in TS, `&[Vec<f64>]` in Rust |
| training set, feature count, gini impurity | `TrainingSet`, `getFeatureCount`, `getGiniImpurity` | `TrainingSet` (borrows slices), `feature_count`, `gini_impurity` | matches |
| decision tree, decision tree options | `DecisionTree` (union of `DecisionTreeLeaf`, `DecisionTreeSplit`), `DecisionTreeOptions` (optional fields) | `DecisionTree` (enum), `DecisionTreeOptions` (`Default`, `Option` where TS computes the default) | idiom |
| grow a decision tree, decision tree prediction | `getDecisionTree(trainingSet, options, random)`, `getDecisionTreePrediction(tree, sample)` | `DecisionTree::new(training_set, options, rng)`, `tree.prediction(sample)` | idiom (constructor and method) |
| regression tree | `getRegressionTree(trainingSet, options, random)` | `regression_tree(training_set, options, rng)` | matches |
| linear regression, linear prediction | `getLinearRegression(trainingSet, ridge)`, `getLinearPrediction(model, sample)` | `linear_regression(training_set, ridge)`, `model.prediction(sample)` | idiom (method) |
| logistic regression, its probabilities and prediction | `getLogisticRegression`, `getLogisticProbabilities`, `getLogisticPrediction` | `LogisticRegression::new`, `.probabilities`, `.prediction` | idiom (constructor and methods); Rust's options hold the descent's in `descent` |
| support vector machine, its score and prediction, radial kernel | `getSupportVectorMachine(trainingSet, options, getKernel)`, `getSupportVectorScore`, `getSupportVectorPrediction`, `getRadialKernel` | `SupportVectorMachine::new(training_set, options, kernel)`, `.score`, `.prediction`, `radial_kernel` | idiom (constructor and methods) |
| nearest neighbour indices, nearest neighbour prediction | `getNearestNeighbourIndices`, `getNearestNeighbourPrediction` | `nearest_neighbour_indices`, `nearest_neighbour_prediction` | matches |
| naive Bayes, its probabilities and prediction | `getNaiveBayes` (a `NaiveBayesClass` list), `getNaiveBayesProbabilities`, `getNaiveBayesPrediction` | `NaiveBayes::new` (holds the `classes`), `.probabilities`, `.prediction` | idiom (constructor and methods) |
| k-means | `getKMeans(samples, options, random)` | `KMeans::new(samples, options, rng)` | idiom (constructor); `KMeansOptions::new(cluster_count)` fills in Rust's defaults |
| density clusters (DBSCAN) | `getDensityClusters` (`null` for a sample on its own) | `density_clusters` (`None`) | matches |
| cluster merges, merged clusters, cluster linkage | `getClusterMerges(samples, linkage)`, `getMergedClusters`, `ClusterLinkage` (words) | `cluster_merges`, `merged_clusters`, `ClusterLinkage` (enum) | matches; only TS has a default linkage |
| frequent item sets, association rules | `getFrequentItemSets`, `getAssociationRules` | `frequent_item_sets`, `association_rules` | matches |
| principal components, projected sample | `getPrincipalComponents`, `getProjectedSample(components, sample)` | `PrincipalComponents::new`, `.projected_sample(sample)` | idiom (constructor and method) |
| non-negative factors | `getNonnegativeFactors(matrix, options, random)` | `NonnegativeFactors::new(matrix, options, rng)` | idiom (constructor); `NonnegativeFactorsOptions::new(part_count)` fills in Rust's defaults |
| decision process, decision outcome | `DecisionProcess` (`getOutcomes`), `DecisionOutcome` | `DecisionProcess` (`outcomes`), `DecisionOutcome` | matches |
| value iteration, Q-learning, policy gradient, best actions | `getValueIteration`, `getQLearning`, `getPolicyGradient`, `getBestActions` | `value_iteration`, `q_learning`, `policy_gradient`, `best_actions` | matches; Rust's options hold the episodes' in `episodes` |
| actor-critic | `getActorCritic(process, options, random)` | `ActorCritic::new(process, options, rng)` | idiom (constructor) |
| random normal | `getRandomNormal(mean, deviation, random)` | `random_normal(mean, deviation, rng)` | matches; only TS has defaults, 0 and 1 |
| posterior (Bayes' theorem) | `getPosterior` (`null` when nothing explains it) | `posterior` (`None`) | matches |
| hidden Markov model, likeliest states (Viterbi), Baum-Welch | `HiddenMarkovModel`, `getLikeliestStates`, `getBaumWelch` | `HiddenMarkovModel`, `likeliest_states`, `baum_welch` | matches |
| state probabilities (forward-backward) | `getStateProbabilities(model, observations)` (`null` when they cannot be) | `StateProbabilities::new(model, observations)` (`None`) | idiom (constructor) |
| Gaussian mixture, mixture probabilities | `getGaussianMixture(samples, options, random)`, `getMixtureProbabilities` | `GaussianMixture::new(samples, options, rng)`, `mixture_probabilities` | idiom (constructor); `GaussianMixtureOptions::new(part_count)` fills in Rust's defaults |
| Kalman model, predicted estimate, corrected estimate, filtered estimates | `KalmanModel`, `getPredictedEstimate(model, estimate)`, `getCorrectedEstimate(model, estimate, measured)`, `getFilteredEstimates` | `KalmanModel`, `model.predicted_estimate`, `model.corrected_estimate`, `filtered_estimates` | idiom (methods) |
| factor graph, beliefs (belief propagation) | `FactorGraph`, `getBeliefs(graph, options)` | `FactorGraph`, `Beliefs::new(graph, options)` | idiom (constructor) |
| Metropolis samples (Markov chain Monte Carlo) | `getMetropolisSamples(problem, options, random)` | `MetropolisSamples::new(problem, options, rng)` | idiom (constructor) |
| forward chaining, backward chaining | `getForwardChaining(knowledge)` (an `Inference` list), `getBackwardChaining(goal, knowledge)` (a `Proof` or `null`) | `forward_chaining`, `backward_chaining` (`None`) | matches; facts are alike by `===` in TS, by `Ord` in Rust |
| satisfiability (DPLL) | `getSatisfiability(clauses)` | `Satisfiability::new(clauses)` | idiom (constructor); why a step was taken is a word in TS, `SatisfiabilityReason` in Rust |
| refutation (resolution) | `getRefutation` (`null` when the clauses can hold) | `refutation` (`None`) | matches |
| parallel plan (Graphplan) | `getParallelPlan(problem)` (`null` when there is no way) | `parallel_plan` (`None`) | matches |
| dense network, its layer outputs, output, cost and backpropagation | `getDenseNetwork(options, random)`, `getLayerOutputs`, `getNetworkOutput`, `getNetworkCost`, `getBackpropagation`, each of a network | `DenseNetwork::new(layout, rng)`, `.layer_outputs`, `.output`, `.cost`, `.backpropagation` | idiom (constructor and methods); Rust keeps the options in `layout` |
| recurrent network, its settled state and backpropagation | `getRecurrentNetwork(options, random)`, `getSettledState`, `getRecurrentBackpropagation` | `RecurrentNetwork::new(layout, rng)`, `.settled_state`, `.backpropagation` | idiom (constructor and methods) |
| trained network | `getTrainedNetwork(training, options, random)`, whose training holds the network's backpropagation | `trained_network(training, options, rng)`, for any `TrainableNetwork` | matches; a function in TS is a trait in Rust |
| vector quantization | `getVectorQuantization(trainingSet, options, random)` (a `TrainingSet` of prototypes) | `VectorQuantizer::new(training_set, options, rng)`, `.training_set()` | idiom (Rust's training sets borrow) |
| growing map | `getGrowingMap(samples, options, random)` (a `MapNode` list) | `growing_map(samples, options, rng)` | matches |
| divided solution, memoized solution, greedy selection | `getDividedSolution(problem, rules)`, `getMemoizedSolution(problem, rules, getKey)`, `getGreedySelection(items, rules)` | `divided_solution`, `memoized_solution`, `greedy_selection` | matches |
| AdaBoost, gradient boosting, their predictions | `getAdaBoost`, `getAdaBoostPrediction`, `getGradientBoosting`, `getGradientBoostingPrediction` | `AdaBoost::new`, `GradientBoosting::new`, `.prediction` | idiom (constructor and method) |
| random forest, random forest votes, random forest prediction | `RandomForest`, `RandomForestOptions`, `getRandomForest`, `getRandomForestVotes`, `getRandomForestPrediction` | `RandomForest::new`, `forest.votes`, `forest.prediction` | idiom (constructor and methods) |
| isolation forest, isolation tree, path length | `IsolationForest`, `IsolationForestOptions`, `IsolationTree`, `getIsolationForest`, `getPathLength(tree, sample)` | `IsolationForest::new`, `IsolationTree` (enum), `tree.path_length(sample)` | idiom (constructor and method) |
| average path length, anomaly score | `getAveragePathLength`, `getAnomalyScore(forest, sample)` | `average_path_length`, `forest.anomaly_score(sample)` | idiom (method for the score) |
| forest label | `getRandomForestPrediction` on a forest it grows | `forest.prediction` on a forest it grows | hyway only: one call in a `.hyway` file, as its `anomaly score` is |
| tree label, forest votes | `getDecisionTreePrediction`, `getRandomForestVotes` on what they grow | `tree.prediction`, `forest.votes` on what they grow | hyway only: one call in a `.hyway` file |
| grown isolation forest | `getIsolationForest` | `IsolationForest::new` | hyway only: `isolation forest` is the type there |
| weighted index | `getWeightedIndex` | `weighted_index` | matches |
| priority queue | `PriorityQueue` (`add`, `takeFirst`, `size`) | `PriorityQueue` (`add`, `take_first`, `size()`) | matches |
| weighted edge, search graph, search result, found path | `WeightedEdge`, `SearchGraph` (its rules are functions), `SearchResult`, `FoundPath` | the same names (`SearchGraph` holds closures) | matches |
| breadth first search, depth first search, uniform cost search | `getBreadthFirstSearch`, `getDepthFirstSearch`, `getUniformCostSearch` | `breadth_first_search`, `depth_first_search`, `uniform_cost_search` | matches |
| greedy best first search, a star search, beam search, iterative deepening search | `getGreedyBestFirstSearch`, `getAStarSearch`, `getBeamSearch`, `getIterativeDeepeningSearch` | `greedy_best_first_search`, `a_star_search`, `beam_search`, `iterative_deepening_search` | matches (`getEstimate` / `estimate` is a function the caller gives) |
| lowest costs, grid route, grid path | `getLowestCosts`, `GridRoute`, `getGridPath` | `lowest_costs`, `GridRoute`, `grid_path` | matches (`getStepCost` / `step_cost` is a function the caller gives) |
| adversarial rules, minimax move, alpha beta move, monte carlo move | `AdversarialRules`, `getMinimaxMove`, `getAlphaBetaMove`, `getMonteCarloMove(state, { rules, options }, random)` | `AdversarialRules`, `minimax_move`, `alpha_beta_move`, `monte_carlo_move(state, (rules, options), rng)` | matches |
| rated move | `RatedMove` with `move` | `RatedMove` with `best_move` | idiom (`move` is a Rust keyword) |
| rated state | `RatedState` | `RatedState` | matches (lower cost is better everywhere) |
| gradient descent, stochastic gradient descent | `getGradientDescent`, `getStochasticGradientDescent` | `gradient_descent`, `stochastic_gradient_descent` | matches (the problem holds the gradient as a function) |
| simulated annealing | `getSimulatedAnnealing` | `simulated_annealing` | matches |
| evolved population, settled swarm | `getEvolvedPopulation`, `getSettledSwarm` | `evolved_population`, `settled_swarm` | matches |
| ant colony | `getAntColony(distances, options, random)` | `AntColony::new(distances, options, rng)` | idiom (constructor) |
| tour length, nearest neighbour tour, random reversal, order crossover | `getTourLength`, `getNearestNeighbourTour`, `getRandomReversal`, `getOrderCrossover` | `tour_length`, `nearest_neighbour_tour`, `random_reversal`, `order_crossover` | matches |
| random index | `getRandomIndex` | `random_unoccupied_index` with nothing occupied | idiom |
| random matching index | `getRandomIndexOf` | none yet | TypeScript only |
| row matrix | `getRowMatrix` | `chunked_items` | idiom |
| column matrix, box matrix, pentomino matrix, unique value indices from matrix | `getColumnMatrix`, `getBoxMatrix`, `getPentominoMatrix`, `getUniqueValueIndicesFromMatrix` | none yet | TypeScript only |
| adjacent mathend, group consolidated collection | `getAdjacentMathendArray`, `getGroupConsolidatedCollectionArray` | none yet | TypeScript only (named before these rules) |
| camel cased, pascal cased, hyphenated, upper cased | `isCamelCased`, `isPascalCased`, `isHyphenated`, `isUpperCased` | `is_camel_cased`, `is_pascal_cased`, `is_hyphenated`, `is_upper_cased` | same |
| camel case, pascal case, hyphenated case, upper case | `toCamelCase`, `toPascalCase`, `toHyphenated`, `toUpperCase` | `camel_case`, `pascal_case`, `hyphenated_case`, `upper_case` | idiom (TypeScript says `to` for one text turned into another) |
| animation, animation frame | `Animation`, `getAnimationFrame` | none yet | TypeScript only (UI) |
| fixed step clock, fixed steps, carried time | `FixedStepClock`, `getFixedSteps` (gives both numbers) | none yet | TypeScript only (UI) |

### Deprecated TypeScript names

None at the moment. The names removed so far, and what to use instead, are in the package's `languages/typescript/CHANGELOG.md`.

Renaming an exported TypeScript name breaks users of the published `hyway` package: add the new name, keep the old one as a deprecated alias for one minor version, then remove it.

## Games

Game logic is functional in TypeScript (`move(state, ...)` returns a new state) and method-based in Rust (`state.apply_move(...)` changes it). That split is a shared idiom, so the same canonical phrase maps to a TS function and a Rust method. Enum values are lowercase strings in TS and variants in Rust; scenarios use the lowercase canonical word.

| Canonical | TypeScript | Rust | Status |
| --- | --- | --- | --- |
| new game | `newGame(options, random)` | `GameState::new(options, random)` | idiom (constructor) |
| move | `move` | `apply_move` | idiom (`move` is a Rust keyword) |
| 2048: slide, continue game, can move, play again | `slide`, `continueGame`, `canMove`, `playAgain` | `slide`, `continue_game`, `can_move`, `play_again` | matches |
| 2048: board, from board | `getBoard`, `fromBoard` | `board`, `GameState::from_board` | matches (constructor idiom for `from_board`) |
| start, toggle pause, tick, set direction | `start`, `togglePause`, `tick`, `setDirection` | `start`, `toggle_pause`, `tick`, `set_direction` | matches |
| tick interval ms | `tickIntervalMs` | `tick_interval_ms` | matches |
| death reason "self" | `"self"` | `DeathReason::SelfCollision` | idiom (`Self` is reserved in Rust) |
| event "spawn food" | `"spawnFood"` | `Event::SpawnFood` | matches |
| runner: new game | `newGame(options)` | `GameState::new(options)` | idiom (constructor; no randomness until waves spawn) |
| runner: act, tick, start, toggle pause | `act`, `tick`, `start`, `togglePause` | `act`, `tick`, `start`, `toggle_pause` | matches |
| runner: score, level, speed, spawn gap, wave size | `getScore`, `getLevel`, `getSpeed`, `getSpawnGap`, `getWaveSize` (functions of the state) | `score`, `level`, `speed`, `spawn_gap`, `wave_size` (methods) | matches |
| runner: player body, obstacle body, airborne | `getPlayerBody(state)`, `getObstacleBody(kind, x)`, `isAirborne(state)` | `player_body`, `GameState::obstacle_body(kind, x)`, `is_airborne` | matches |
| match tile group: new game | `newGame(options, random)` | `GameState::new(options, random)` | idiom (constructor) |
| match tile group: swap, from rows, checked options | `swap`, `fromRows`, `getCheckedOptions` | `swap`, `GameState::from_rows`, `GameState::checked_options` | matches (constructor idiom for `from_rows`) |
| match tile group: cell sides, waiting tiles, side queue, matched points, can swap | `getCellSides`, `getWaitingTiles`, `getSideQueue`, `getMatchedPoints`, `canSwap` (functions of the state) | `cell_sides`, `waiting_tiles`, `side_queue`, `matched_points`, `can_swap` (methods) | matches |
| match tile group: box size, max blast radius | `getBoxSize(matchSize)`, `getMaxBlastRadius(width, height)` | `box_size(match_size)`, `max_blast_radius(width, height)` | matches |
| match tile group: sides, over reasons | `"top"`, `"movesSpent"`, `"stuck"` | `Side::Top`, `OverReason::MovesSpent`, `OverReason::Stuck` | matches |
| queue sort: new game, from board, filled board | `newGame(options, random)`, `fromBoard`, `getFilledBoard` | `GameState::new(options, random)`, `GameState::from_board`, `GameState::filled_board` | idiom (constructors) |
| queue sort: pour, select queue, undo, restart | `pour`, `selectQueue`, `undo`, `restart` | `pour`, `select_queue`, `undo`, `restart` | matches |
| queue sort: can pour, queue complete, solution | `canPour`, `isQueueComplete`, `getSolution` | `can_pour`, `is_queue_complete`, `solution` | matches |
| shepherd: new game, from pens, sort | `newGame(options, random)`, `fromPens`, `sort` | `GameState::new(options, random)`, `GameState::from_pens`, `sort` | matches (constructor idiom for the first two) |
| shepherd: herd, pen count | `getHerd`, `getPenCount` | `GameState::herd`, `pen_count` | matches |
| inner circle: new game | `newGame(options, random)` | `GameState::new(options, random)` | idiom (constructor) |
| inner circle: steer, head to, worth | `steer`, `headTo`, `getWorth` | `steer`, `head_to`, `worth` | matches |
| ice slide: new game | `newGame(options, random)` | `GameState::new(options, random)` | idiom (constructor) |
| ice slide: slide, restart, from grid, grid | `slide`, `restart`, `fromGrid`, `getGrid` (return a new state) | `slide`, `restart`, `GameState::from_grid`, `grid` (change the state) | matches; Rust's `slide` returns only the events, and an empty list means nothing moved |
| ice slide: solution, hint | `getSolution(state)`, `getHint(state)` | `solution`, `hint` (methods) | matches |
| ice slide: cells, events | `"ice"`, `"rock"`, `"gem"`, `"piece"`; `"slide"`, `"collect"`, `"win"` | `Cell::Ice`, ...; `Event::Slide`, `Event::Collect`, `Event::Win` | matches |
| runner: actions, obstacles, movements | `"jump"`, `"hurdle"`, `"sliding"` | `Action::Jump`, `ObstacleKind::Hurdle`, `Movement::Sliding` | matches |

## Adding a language

1. Spell every canonical phrase with that language's official style guide. Keep the words and their order; only casing, prefixes and separators change.
2. Use `get` (or `Get`) for value-returning functions only where the language's own convention does (TypeScript, Java, Kotlin, C#). Drop it where the convention is a plain noun (Rust, Python, Go, Swift).
3. Predicates start with `is` / `has` / `can` in every language, cased the language's way.
4. Mirror the folder path (`<area>/<subarea>/`), one exported item per file, file named after the item in the language's file-naming style.
5. Add a column for the language to the tables in this file and a tag (`@python`, `@go`, ...) to every shared scenario the language implements. See AGENTS.md, Testing.

| Kind | TypeScript | Rust | PHP | Python | Go | Kotlin / Java | C# | Swift |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Value | `getRampedNumber` | `ramped_number` | `getRampedNumber` | `ramped_number` | `RampedNumber` (exported) | `getRampedNumber` | `GetRampedNumber` | `rampedNumber` |
| Predicate | `isPointInGrid` | `is_point_in_grid` | `isPointInGrid` | `is_point_in_grid` | `IsPointInGrid` | `isPointInGrid` | `IsPointInGrid` | `isPointInGrid` |
| Type | `GridPoint` | `GridPoint` | `GridPoint` (final readonly class) | `GridPoint` | `GridPoint` | `GridPoint` | `GridPoint` | `GridPoint` |
| Constant | `DIRECTION_DELTAS` | `DIRECTION_DELTAS` | `DIRECTION_DELTAS` | `DIRECTION_DELTAS` | `DirectionDeltas` | `DIRECTION_DELTAS` | `DirectionDeltas` | `directionDeltas` |
| File | `getRampedNumber.ts` | `ramped_number.rs` | `getRampedNumber.php` (Composer `autoload.files`), `GridPoint.php` (PSR-4) | `ramped_number.py` | `ramped_number.go` | `RampedNumber.kt` / `.java` (in a holder class) | `RampedNumber.cs` (in a static class) | `RampedNumber.swift` |
| Folder | `data-structures/` | `data_structures/` | `DataStructures/` (namespace `Hyway\Core\DataStructures`) | `data_structures/` | `datastructures/` | `datastructures/` | `DataStructures/` | `DataStructures/` |

### Files other than library items

| Kind | TypeScript | Rust |
| --- | --- | --- |
| Game module (one topic) | `matching.ts` | `matching.rs` |
| Feature | `features/library/<area>.feature`, `features/games/<game>/<topic>.feature` (kebab-case) | same files |
| hyway file | `languages/hyway/<layer>/<area>/<canonical-phrase>.hyway`, `games/<game>/hyway/game.hyway` and `<topic>.hyway` (kebab-case) | same files |
| Step file | `tests/<topic>-steps.ts` | `tests/cucumber/steps/<topic>.rs` |
| Scenario state, parsing | `tests/world.ts`, `tests/parsing.ts` | `tests/cucumber/world.rs`, `tests/cucumber/parsing.rs` |

ESLint checks TypeScript names (`@typescript-eslint/naming-convention`, `hyway/file-name-matches-export` in `languages/`); rustc's `non_snake_case` and `non_camel_case_types` check Rust names.

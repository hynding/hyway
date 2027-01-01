use std::collections::{BTreeMap, VecDeque};
use std::fs;
use std::path::PathBuf;
use std::process::Output;

use cucumber::World;
use hyway_core::data_formats::json::JsonValue;
use hyway_core::data_formats::markdown::MarkdownDocument;
use hyway_core::data_structures::grids::GridPoint;
use hyway_core::hyway::HywayLanguage;
use hyway_core::inference::factor_graphs::FactorGraph;
use hyway_core::inference::filtering::KalmanModel;
use hyway_core::inference::hidden_markov_models::HiddenMarkovModel;
use hyway_core::inference::mixtures::GaussianPart;
use hyway_core::machine_learning::clustering::ClusterMerge;
use hyway_core::machine_learning::components::PrincipalComponents;
use hyway_core::machine_learning::decision_trees::DecisionTree;
use hyway_core::machine_learning::isolation_forests::IsolationForest;
use hyway_core::machine_learning::random_forests::RandomForest;
use hyway_core::math::geometry::Direction;
use hyway_core::math::random::{Rng, SeededRng};
use hyway_core::neural_networks::dense_networks::DenseNetwork;
use hyway_core::neural_networks::growing_maps::MapNode;
use hyway_core::neural_networks::recurrent_networks::RecurrentNetwork;
use hyway_core::neural_networks::vector_quantization::VectorQuantizer;
use hyway_core::reasoning::chaining::HornRule;
use hyway_core::reasoning::planning::PlanningAction;
use hyway_core::search::paths::WeightedEdge;

#[derive(Debug, Default, World)]
pub struct CoreWorld {
    pub line: Vec<Option<i64>>,
    pub merged: Vec<i64>,
    pub rngs: Vec<SeededRng>,
    pub direction: Option<Direction>,
    pub queue: VecDeque<Direction>,
    pub point: Option<GridPoint>,
    /// Where each step of each node leads: a row per node, a column per step.
    pub next_nodes: Vec<Vec<usize>>,
    pub boolean: bool,
    pub integer: i64,
    pub text: String,
    pub data_formats: DataFormatsState,
    pub markdown: Option<MarkdownDocument>,
    pub machine_learning: MachineLearningState,
    pub hyway: HywayState,
    pub algorithms: AlgorithmsState,
}

/// Scenario state for the search, optimization and other algorithm steps.
#[derive(Debug, Default)]
pub struct AlgorithmsState {
    /// The edges that leave each node of the scenario's graph.
    pub edges: Vec<Vec<WeightedEdge>>,
    /// Rows of numbers a scenario gives: estimates, places, observations.
    pub rows: Vec<Vec<f64>>,
    /// The rows of a map a scenario draws.
    pub map: Vec<String>,
    /// Baskets of items a scenario gives.
    pub baskets: Vec<Vec<String>>,
    /// The clusters a scenario merged.
    pub merges: Vec<ClusterMerge>,
    /// The principal components a scenario found.
    pub components: Option<PrincipalComponents>,
    /// A row of places to act in, and how often a step works out or slips.
    pub row: PlaceRow,
    /// The hidden Markov model a scenario gives or learns.
    pub hidden_markov_model: HiddenMarkovModel,
    /// The parts of the mixture a scenario found.
    pub parts: Vec<GaussianPart>,
    /// The Kalman model a scenario gives.
    pub kalman_model: Option<KalmanModel>,
    /// The variables and factors a scenario gives.
    pub factor_graph: FactorGraph,
    /// What a scenario knows to hold, and the rules for what follows.
    pub facts: Vec<String>,
    pub rules: Vec<HornRule<String>>,
    /// The networks a scenario gives, makes or trains.
    pub dense_network: Option<DenseNetwork>,
    pub recurrent_network: Option<RecurrentNetwork>,
    /// The prototypes a scenario learnt, and the map it grew.
    pub prototypes: Option<VectorQuantizer<String>>,
    pub map_nodes: Vec<MapNode>,
    /// Clauses a scenario gives.
    pub clauses: Vec<Vec<i32>>,
    /// What can be done in a scenario that plans.
    pub actions: Vec<PlanningAction<String>>,
    /// What the last action gave, as text, by what it is.
    results: BTreeMap<&'static str, String>,
}

/// A row of places, and how often a step along it works out or slips.
#[derive(Clone, Copy, Debug, Default)]
pub struct PlaceRow {
    pub place_count: usize,
    pub step_chance: f64,
    pub slip_chance: f64,
}

impl AlgorithmsState {
    /// Keeps what an action gave, by what it is.
    pub fn keep(&mut self, results: impl IntoIterator<Item = (&'static str, String)>) {
        self.results.extend(results);
    }

    /// What the last action gave under `name`; fails when it gave no such thing.
    pub fn result(&self, name: &str) -> &str {
        self.results
            .get(name)
            .unwrap_or_else(|| panic!("no {name}: add a step that gives one"))
    }
}

/// Scenario state for the hyway language steps: the hyway files a scenario writes from.
#[derive(Debug, Default)]
pub struct HywayState {
    pub game: String,
    /// The topic a scenario gives or names; `topics` are the game's other topics.
    pub topic: String,
    pub topics: Vec<String>,
    pub wrappings: Vec<String>,
    /// The maps a scenario changed; the project's own hold for the other languages.
    pub changed_maps: BTreeMap<HywayLanguage, String>,
    /// The library files a scenario gives, by their language and the export they declare.
    pub exports: BTreeMap<(HywayLanguage, String), String>,
    /// What a check of the first wrapping found.
    pub problems: Vec<String>,
    pub formatting: HywayFormatting,
    /// The project a scenario runs the hyway command in, and what the last run gave.
    pub project: Option<HywayProject>,
    pub command: Option<Output>,
}

/// The file a scenario formats: where it is, and its text before and after.
#[derive(Debug, Default)]
pub struct HywayFormatting {
    pub path: String,
    pub written: String,
    pub formatted: String,
}

/// A scenario's own project folder, which goes when the scenario does.
#[derive(Debug)]
pub struct HywayProject {
    pub folder: PathBuf,
}

impl Drop for HywayProject {
    fn drop(&mut self) {
        // A scenario that never wrote a file has no folder to remove.
        let _ = fs::remove_dir_all(&self.folder);
    }
}

/// Scenario state for the sampling, statistics and machine learning steps.
#[derive(Debug, Default)]
pub struct MachineLearningState {
    pub rng: ScenarioRng,
    pub samples: Vec<Vec<f64>>,
    pub labels: Vec<String>,
    pub picked: Vec<String>,
    pub tree: Option<DecisionTree<String>>,
    pub forest: Option<RandomForest<String>>,
    pub isolation_forest: Option<IsolationForest>,
}

/// The random numbers a scenario gave, in order and starting over after the last, or its seeded random.
#[derive(Debug, Default)]
pub enum ScenarioRng {
    #[default]
    Missing,
    Scripted {
        values: Vec<f64>,
        next: usize,
    },
    Seeded(SeededRng),
}

impl Rng for ScenarioRng {
    fn next_f64(&mut self) -> f64 {
        match self {
            Self::Missing => panic!("no random: add a step that gives random numbers or a seed"),
            Self::Scripted { values, next } => {
                let value = values[*next % values.len()];
                *next += 1;
                value
            }
            Self::Seeded(rng) => rng.next_f64(),
        }
    }
}

/// Scenario state for the data format steps: the options given and the outcome of the last action.
#[derive(Debug, Default)]
pub struct DataFormatsState {
    pub options: Vec<(String, String)>,
    pub outcome: Option<Outcome>,
}

/// What parsing, writing or converting gave: a value, a text, or the failure's message.
#[derive(Debug)]
pub enum Outcome {
    Value(JsonValue),
    Text(String),
    Failure(String),
}

pub fn parse_direction(name: &str) -> Direction {
    match name {
        "up" => Direction::Up,
        "down" => Direction::Down,
        "left" => Direction::Left,
        "right" => Direction::Right,
        other => panic!("unknown direction {other:?}"),
    }
}

pub fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

pub fn join<T: ToString>(items: impl IntoIterator<Item = T>) -> String {
    items
        .into_iter()
        .map(|i| i.to_string())
        .collect::<Vec<_>>()
        .join(",")
}

/// Bayes' theorem.
pub mod bayes;
/// Variables, and what is known about which of their states go together.
pub mod factor_graphs;
/// Where something is, from measurements that are a little off.
pub mod filtering;
/// States that are not seen, behind what is.
pub mod hidden_markov_models;
/// States drawn by their weights alone.
pub mod markov_chains;
/// Bells that samples come from.
pub mod mixtures;

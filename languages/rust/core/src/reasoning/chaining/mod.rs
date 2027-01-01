mod backward_chaining;
mod forward_chaining;
mod horn_rule;
mod inference;
mod knowledge;
mod proof;
mod rules_by_fact;

pub use backward_chaining::backward_chaining;
pub use forward_chaining::forward_chaining;
pub use horn_rule::HornRule;
pub use inference::Inference;
pub use knowledge::Knowledge;
pub use proof::Proof;

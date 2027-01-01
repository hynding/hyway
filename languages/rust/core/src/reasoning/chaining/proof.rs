use std::rc::Rc;

/// Why a fact holds: it is known (`rule` is `None`), or a rule gives it for the reasons proved below.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Proof<F> {
    /// What is proved.
    pub fact: F,
    /// The index of the rule that gives it.
    pub rule: Option<usize>,
    /// A proof for each condition of the rule; one that is needed twice is shared.
    pub reasons: Vec<Rc<Proof<F>>>,
}

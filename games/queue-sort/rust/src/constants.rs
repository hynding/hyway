//! Limits of the options and of the solver's search.

pub const MIN_QUEUE_SIZE: usize = 2;
pub const MAX_QUEUE_SIZE: usize = 8;
pub const MIN_KINDS: usize = 2;
pub const MAX_KINDS: usize = 12;
pub const MIN_EMPTY_QUEUES: usize = 1;
pub const MAX_EMPTY_QUEUES: usize = 4;

/// Deals tried before a new game settles for one the solver could not finish.
pub const MAX_DEAL_ATTEMPTS: usize = 50;

/// Distinct arrangements the solver looks at before it gives up.
pub const MAX_SOLVER_STATES: usize = 50_000;

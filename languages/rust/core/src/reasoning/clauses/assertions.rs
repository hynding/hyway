use super::Clause;

/// Panics unless every statement is a number other than 0, with the message of hyway/core.
pub(super) fn assert_clauses(clauses: &[Clause]) {
    assert!(
        clauses.iter().flatten().all(|&literal| literal != 0),
        "statements must be whole numbers other than 0"
    );
}

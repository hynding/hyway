/// How a problem is solved by way of smaller ones.
#[derive(Clone, Copy, Debug)]
pub struct DivisionRules<Parts, Solve> {
    /// The smaller problems to solve first, `parts(&problem)`; none for a problem that is solved at
    /// once.
    pub parts: Parts,
    /// The solution of a problem from those of its parts, in the same order,
    /// `solution(&problem, part_solutions)`.
    pub solution: Solve,
}

/// Something to make as cheap as possible by breeding the best tries so far.
#[derive(Clone, Copy, Debug)]
pub struct EvolutionProblem<NewGenome, Cost, Child, Mutant> {
    /// A genome made at random, for the first generation.
    pub new_genome: NewGenome,
    /// What a genome costs; lower is better.
    pub cost: Cost,
    /// A genome with something of both parents.
    pub child: Child,
    /// A genome with a small change.
    pub mutant: Mutant,
}

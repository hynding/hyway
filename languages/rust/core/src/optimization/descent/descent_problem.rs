/// Something to make as low as it goes, known by its slope.
#[derive(Clone, Copy, Debug)]
pub struct DescentProblem<'a, Gradient> {
    /// The point to go down from.
    pub start: &'a [f64],
    /// The slope at a point along each of its coordinates.
    pub gradient: Gradient,
}

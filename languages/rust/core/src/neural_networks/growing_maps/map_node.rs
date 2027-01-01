use crate::data_structures::grids::GridPoint;

/// A node of a map.
#[derive(Clone, Debug, PartialEq)]
pub struct MapNode {
    /// Where it is on the map.
    pub place: GridPoint,
    /// What the samples near it are like.
    pub weights: Vec<f64>,
}

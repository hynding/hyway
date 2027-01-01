/// What counts as the distance between clusters.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ClusterLinkage {
    /// That of their nearest samples.
    Single,
    /// That of their furthest samples.
    Complete,
    /// The mean of all distances between their samples.
    #[default]
    Average,
}

impl ClusterLinkage {
    /// How far a cluster is from the union of two others, each given by how far it is and how many
    /// samples it has.
    pub(super) fn linked_distance(self, first: (f64, f64), second: (f64, f64)) -> f64 {
        let ((distance, size), (other_distance, other_size)) = (first, second);
        match self {
            Self::Single => distance.min(other_distance),
            Self::Complete => distance.max(other_distance),
            Self::Average => (distance * size + other_distance * other_size) / (size + other_size),
        }
    }
}

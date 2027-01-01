/// Two clusters that became one. A cluster's number is the index of its sample when it is one
/// sample; the first merge makes the cluster whose number is the count of samples, and each next one
/// the next.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ClusterMerge {
    /// The lower number of the two.
    pub first: usize,
    /// The higher number of the two.
    pub second: usize,
    /// How far apart they were.
    pub distance: f64,
    /// How many samples are in the new cluster.
    pub size: usize,
}

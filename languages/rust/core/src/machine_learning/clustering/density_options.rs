/// What counts as crowded.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct DensityOptions {
    /// How far apart two samples can be and still count as near, above 0.
    pub radius: f64,
    /// How many samples are near one in a crowd, itself included.
    pub min_samples: usize,
}

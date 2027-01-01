use crate::assertions::assert_part_count;
use crate::machine_learning::feature_count;
use crate::math::count_as_number;
use crate::math::linear_algebra::{dot_product, symmetric_eigenpairs, transposed_matrix};
use crate::math::statistics::{centred_values, mean};

/// The directions in which samples differ most.
#[derive(Clone, Debug, PartialEq)]
pub struct PrincipalComponents {
    /// The mean of each feature: the middle of the samples.
    pub means: Vec<f64>,
    /// Directions at right angles to one another, each of length 1, the one with most variance
    /// first.
    pub components: Vec<Vec<f64>>,
    /// How much the samples vary along each component.
    pub variances: Vec<f64>,
}

impl PrincipalComponents {
    /// Principal component analysis: the `component_count` directions in which the samples vary
    /// most; `getPrincipalComponents` in hyway/core.
    ///
    /// # Panics
    /// When the samples are unusable (see [`feature_count`]), or there are to be no components or
    /// more than features ("component count must be between 1 and 2").
    #[must_use]
    pub fn new(samples: &[Vec<f64>], component_count: usize) -> Self {
        assert_part_count(component_count, feature_count(samples), "component count");
        let features = transposed_matrix(samples);
        let centred: Vec<Vec<f64>> = features
            .iter()
            .map(|values| centred_values(values))
            .collect();
        let count = count_as_number(samples.len());
        let covariances_of = |feature: &Vec<f64>| -> Vec<f64> {
            let others = centred.iter();
            others
                .map(|other| dot_product(feature, other) / count)
                .collect()
        };
        let covariances: Vec<Vec<f64>> = centred.iter().map(covariances_of).collect();
        let pairs = symmetric_eigenpairs(&covariances).into_iter();
        let (components, variances) = pairs
            .take(component_count)
            .map(|pair| (pair.vector, pair.value))
            .unzip();
        Self {
            means: features.iter().map(|values| mean(values)).collect(),
            components,
            variances,
        }
    }

    /// Where the sample is along each component, measured from the middle of the samples, which says
    /// most of it in fewer numbers; `getProjectedSample` in hyway/core.
    ///
    /// # Panics
    /// When the sample does not fit, with "sample must have as many features as the samples".
    #[must_use]
    pub fn projected_sample(&self, sample: &[f64]) -> Vec<f64> {
        assert!(
            sample.len() == self.means.len(),
            "sample must have as many features as the samples"
        );
        let pairs = sample.iter().zip(&self.means);
        let centred: Vec<f64> = pairs.map(|(value, mean)| value - mean).collect();
        let components = self.components.iter();
        components
            .map(|component| dot_product(component, &centred))
            .collect()
    }
}

use crate::assertions::assert_positive;
use crate::math::geometry::euclidean_distance;

/// A kernel by which samples are alike when they are near: 1 in one place, and less the further
/// apart, measured in `width`s (a Gaussian). It lets a border bend; `getRadialKernel` in hyway/core.
///
/// # Panics
/// When the width is not above 0, with "width must be above 0".
pub fn radial_kernel(width: f64) -> impl Fn(&[f64], &[f64]) -> f64 {
    assert_positive(width, "width");
    move |sample, other_sample| {
        let distance = euclidean_distance(sample, other_sample) / width;
        (-distance * distance / 2.0).exp()
    }
}

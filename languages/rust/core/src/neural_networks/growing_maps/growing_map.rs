use super::open_map::OpenMap;
use super::{GrowingMapOptions, MapNode};
use crate::data_structures::arrays::{random_item, shuffled_array};
use crate::data_structures::grids::GridPoint;
use crate::machine_learning::feature_count;
use crate::math::count_as_number;
use crate::math::random::Rng;

const FIRST_PLACES: [(i32, i32); 4] = [(0, 0), (1, 0), (0, 1), (1, 1)];

/// A growing self-organizing map: nodes on a grid that come to lie among the samples, neighbours on
/// the map near each other, so that it shows in two dimensions what the samples are like;
/// `getGrowingMap` in hyway/core. It starts from four nodes and grows at its edge where the samples
/// are not met well. Features of much the same size count alike.
///
/// # Panics
/// When the samples are unusable, see [`feature_count`], or an option is, with a message that names it.
pub fn growing_map(
    samples: &[Vec<f64>],
    options: GrowingMapOptions,
    rng: &mut impl Rng,
) -> Vec<MapNode> {
    let threshold = -count_as_number(feature_count(samples)) * options.spread_factor.ln();
    options.assert_usable();
    let mut map = OpenMap::default();
    for (x, y) in FIRST_PLACES {
        let weights = random_item(samples, rng).cloned().unwrap_or_default();
        map.add(GridPoint { x, y }, weights);
    }
    let epoch_count = options.growing_epoch_count + options.smoothing_epoch_count;
    for epoch in 0..epoch_count {
        map.forget_errors();
        for (place, sample) in shuffled_array(samples, rng).iter().enumerate() {
            let epochs = count_as_number(place) / count_as_number(samples.len());
            let progress = (count_as_number(epoch) + epochs) / count_as_number(epoch_count);
            let nearest = map.learn(sample, options.learning_rate * (1.0 - progress));
            if epoch < options.growing_epoch_count {
                map.grow(nearest, threshold);
            }
        }
    }
    map.into_nodes()
}

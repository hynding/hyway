use hyway_core::math::random::{random_boolean, Rng};
use hyway_core::math::statistics::mean;

use crate::constants::{
    FEATURE_COUNT, HERD_MARGIN, MAX_DRAWS, MIN_HERD_DISTANCE, MIN_STRAY_DISTANCE, RIGHT_HERD_CHANCE,
};
use crate::{Critter, Kind, Options, Pen};

const PENS: [Pen; 2] = [Pen::Left, Pen::Right];

/// Straight-line distance between two looks.
#[must_use]
pub fn distance(a: &[f64], b: &[f64]) -> f64 {
    a.iter()
        .zip(b)
        .map(|(x, y)| (x - y) * (x - y))
        .sum::<f64>()
        .sqrt()
}

/// Each feature drawn from `rng` between `min` and `max`.
fn draw_features(min: f64, max: f64, rng: &mut impl Rng) -> Vec<f64> {
    (0..FEATURE_COUNT)
        .map(|_| min + rng.next_f64() * (max - min))
        .collect()
}

/// Draws until `is_far_enough` accepts, giving up after `MAX_DRAWS` and keeping the last draw.
fn draw_until(
    mut draw: impl FnMut() -> Vec<f64>,
    is_far_enough: impl Fn(&[f64]) -> bool,
) -> Vec<f64> {
    let mut features = draw();
    for _ in 1..MAX_DRAWS {
        if is_far_enough(&features) {
            break;
        }
        features = draw();
    }
    features
}

/// The left and the right herd's looks, kept off the edges and at least `MIN_HERD_DISTANCE` apart.
pub fn herd_looks(rng: &mut impl Rng) -> Vec<Vec<f64>> {
    let left = draw_features(HERD_MARGIN, 1.0 - HERD_MARGIN, rng);
    let right = draw_until(
        || draw_features(HERD_MARGIN, 1.0 - HERD_MARGIN, rng),
        |features| distance(&left, features) >= MIN_HERD_DISTANCE,
    );
    vec![left, right]
}

/// The look of each pen's herd: the mean of its critters' features.
pub fn pen_looks(pens: &[Critter]) -> Vec<Vec<f64>> {
    PENS.iter()
        .map(|&pen| {
            let herd: Vec<&Critter> = pens
                .iter()
                .filter(|critter| critter.kind == Kind::from(pen))
                .collect();
            (0..FEATURE_COUNT)
                .map(|feature| {
                    let values: Vec<f64> = herd.iter().map(|c| c.features[feature]).collect();
                    mean(&values)
                })
                .collect()
        })
        .collect()
}

/// A herd's look and the pen it lives in.
struct Herd<'a> {
    look: &'a [f64],
    pen: Pen,
}

/// A critter of the pen's herd: each feature within `spread` of the herd's look, kept between 0 and 1.
fn herd_critter(herd: &Herd<'_>, spread: f64, rng: &mut impl Rng) -> Critter {
    let features = herd
        .look
        .iter()
        .map(|value| (value + (rng.next_f64() * 2.0 - 1.0) * spread).clamp(0.0, 1.0))
        .collect();
    Critter {
        features,
        kind: herd.pen.into(),
    }
}

/// A stray: any look at least `MIN_STRAY_DISTANCE` from both herds.
fn stray_critter(looks: &[Vec<f64>], rng: &mut impl Rng) -> Critter {
    let features = draw_until(
        || draw_features(0.0, 1.0, rng),
        |drawn| {
            looks
                .iter()
                .all(|look| distance(look, drawn) >= MIN_STRAY_DISTANCE)
        },
    );
    Critter {
        features,
        kind: Kind::Stray,
    }
}

/// The next critter to sort: a stray with the stray chance, else one of either herd.
pub fn next_critter(herds: &[Vec<f64>], options: &Options, rng: &mut impl Rng) -> Critter {
    if random_boolean(options.stray_chance, rng) {
        return stray_critter(herds, rng);
    }
    let index = usize::from(random_boolean(RIGHT_HERD_CHANCE, rng));
    let herd = Herd {
        look: &herds[index],
        pen: PENS[index],
    };
    herd_critter(&herd, options.spread, rng)
}

/// The starting pens: `pen_size` critters of the left herd, then as many of the right.
pub fn starting_pens(looks: &[Vec<f64>], options: &Options, rng: &mut impl Rng) -> Vec<Critter> {
    let mut pens = Vec::with_capacity(options.pen_size * PENS.len());
    for (index, &pen) in PENS.iter().enumerate() {
        let herd = Herd {
            look: &looks[index],
            pen,
        };
        pens.extend((0..options.pen_size).map(|_| herd_critter(&herd, options.spread, rng)));
    }
    pens
}

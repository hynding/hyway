use super::{vector_length, Vector};
use crate::math::random::{random_number, Rng};

/// One draw in five misses the circle, so this many misses in a row do not happen by chance.
const MAX_DRAWS: usize = 32;

/// A random vector at most `max_length` long, every place in that circle as likely as any other;
/// `getRandomVector` in hyway/core. It draws an x and a y in the square around the circle until
/// they lie in it, since working one out from an angle gives other last digits in other languages.
/// A random that only ever misses gives 0,0.
pub fn random_vector(max_length: f64, rng: &mut impl Rng) -> Vector {
    for _ in 0..MAX_DRAWS {
        let x = random_number(-max_length, max_length, rng);
        let y = random_number(-max_length, max_length, rng);
        let vector = Vector { x, y };
        if vector_length(vector) <= max_length {
            return vector;
        }
    }
    Vector::default()
}

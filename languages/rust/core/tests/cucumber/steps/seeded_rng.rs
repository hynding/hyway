use cucumber::{given, then};
use hyway_core::math::random::{Rng, SeededRng};

use crate::world::CoreWorld;

#[given(expr = "two seeded randoms with seed {int}")]
fn two_seeded_randoms(world: &mut CoreWorld, seed: u64) {
    world.rngs = vec![SeededRng::new(seed), SeededRng::new(seed)];
}

#[then(regex = r"^they should produce the same sequence in \[0, 1\)$")]
fn same_sequence(world: &mut CoreWorld) {
    for _ in 0..100 {
        let a = world.rngs[0].next_f64();
        let b = world.rngs[1].next_f64();
        // Same seed means bit-for-bit the same value, so compare exactly.
        assert_eq!(a.to_bits(), b.to_bits());
        assert!((0.0..1.0).contains(&a));
    }
}

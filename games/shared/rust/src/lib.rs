//! Primitives shared by the game crates.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Direction {
    Up,
    Down,
    Left,
    Right,
}

impl Direction {
    pub fn opposite(self) -> Self {
        match self {
            Self::Up => Self::Down,
            Self::Down => Self::Up,
            Self::Left => Self::Right,
            Self::Right => Self::Left,
        }
    }

    /// Per-step `(dx, dy)` offsets; y grows downward.
    pub fn delta(self) -> (i32, i32) {
        match self {
            Self::Up => (0, -1),
            Self::Down => (0, 1),
            Self::Left => (-1, 0),
            Self::Right => (1, 0),
        }
    }
}

/// Source of randomness; implement it to plug in any RNG.
pub trait Rng {
    /// Returns a value in `[0, 1)`.
    fn next_f64(&mut self) -> f64;
}

/// Small deterministic RNG (SplitMix64) for tests and replays.
#[derive(Clone, Debug)]
pub struct SeededRng(u64);

impl SeededRng {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl Rng for SeededRng {
    fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z >> 11) as f64 / (1u64 << 53) as f64
    }
}

/// Picks a uniformly random element, or `None` when the slice is empty.
pub fn pick_random<'a, T>(items: &'a [T], rng: &mut impl Rng) -> Option<&'a T> {
    if items.is_empty() {
        return None;
    }
    let i = ((rng.next_f64() * items.len() as f64) as usize).min(items.len() - 1);
    Some(&items[i])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rng_is_deterministic_and_in_range() {
        let (mut a, mut b) = (SeededRng::new(5), SeededRng::new(5));
        for _ in 0..100 {
            let v = a.next_f64();
            assert_eq!(v, b.next_f64());
            assert!((0.0..1.0).contains(&v));
        }
    }

    #[test]
    fn pick_random_handles_empty_and_bounds() {
        struct Fixed(f64);
        impl Rng for Fixed {
            fn next_f64(&mut self) -> f64 {
                self.0
            }
        }
        assert_eq!(pick_random::<u8>(&[], &mut Fixed(0.5)), None);
        assert_eq!(pick_random(&[1, 2, 3], &mut Fixed(0.0)), Some(&1));
        assert_eq!(pick_random(&[1, 2, 3], &mut Fixed(0.999_999)), Some(&3));
    }

    #[test]
    fn direction_helpers() {
        assert_eq!(Direction::Up.opposite(), Direction::Down);
        assert_eq!(Direction::Left.delta(), (-1, 0));
    }
}

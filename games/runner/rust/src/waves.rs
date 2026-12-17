use crate::types::ObstacleKind;
use crate::types::ObstacleKind::{Beam, Brute, Drone, Hurdle};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct WaveEntry {
    pub kind: ObstacleKind,
    /// Distance into the wave: further ahead for obstacles ahead, further back for chasers.
    pub offset: i32,
}

const fn entry(kind: ObstacleKind, offset: i32) -> WaveEntry {
    WaveEntry { kind, offset }
}

/// Waves of obstacles, each a mix of actions to chain in quick succession.
/// A wave's size is its number of obstacles; bigger waves unlock as the game goes on.
pub const WAVE_PATTERNS: &[&[WaveEntry]] = &[
    &[entry(Hurdle, 0)],
    &[entry(Beam, 0)],
    &[entry(Drone, 0)],
    &[entry(Brute, 0)],
    &[entry(Hurdle, 0), entry(Drone, 600)],
    &[entry(Beam, 0), entry(Hurdle, 900)],
    &[entry(Hurdle, 0), entry(Brute, 0)],
    &[entry(Drone, 0), entry(Beam, 700)],
    &[entry(Hurdle, 0), entry(Beam, 900), entry(Drone, 1700)],
    &[entry(Beam, 0), entry(Drone, 700), entry(Brute, 0)],
];

/// The largest wave in `WAVE_PATTERNS`, and so the highest allowed max wave size.
pub fn largest_wave_size() -> usize {
    WAVE_PATTERNS
        .iter()
        .map(|wave| wave.len())
        .max()
        .unwrap_or(0)
}

/// How far the wave reaches ahead of where it starts; the next gap is measured from there.
pub fn wave_length(wave: &[WaveEntry]) -> i32 {
    wave.iter().map(|entry| entry.offset).max().unwrap_or(0)
}

#![expect(
    clippy::cast_possible_wrap,
    reason = "the largest wave pattern holds a handful of obstacles"
)]

use crate::waves::largest_wave_size;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Options {
    /// World units per tick at the start.
    pub base_speed: i64,
    pub max_speed: i64,
    /// Speed added per level.
    pub speed_step: i64,
    /// Distance per level; speed, spawn gap and wave size change once per level.
    pub level_distance: i64,
    /// Distance between waves of obstacles at the start.
    pub base_spawn_gap: i64,
    pub min_spawn_gap: i64,
    /// Spawn gap removed per level.
    pub spawn_gap_step: i64,
    /// Most obstacles in one wave.
    pub max_wave_size: i64,
    /// Levels between each increase of the wave size.
    pub levels_per_wave_size: i64,
    /// Ticks an action waits for its chance to run, so quick key sequences aren't lost.
    pub action_buffer_ticks: u32,
}

impl Default for Options {
    fn default() -> Self {
        Self {
            base_speed: 15,
            max_speed: 36,
            speed_step: 1,
            level_distance: 3000,
            base_spawn_gap: 1400,
            min_spawn_gap: 500,
            spawn_gap_step: 40,
            max_wave_size: largest_wave_size() as i64,
            levels_per_wave_size: 8,
            action_buffer_ticks: 8,
        }
    }
}

impl Options {
    /// Rejects options the game can't run with.
    ///
    /// # Panics
    /// With the same messages as the TypeScript `RangeError`s, e.g. "max wave size must be between 1 and 3".
    pub fn validate(&self) {
        assert!(self.base_speed >= 1, "base speed must be at least 1");
        assert!(
            self.max_speed >= self.base_speed,
            "max speed must be at least the base speed"
        );
        assert!(
            self.level_distance >= 1,
            "level distance must be at least 1"
        );
        assert!(
            self.min_spawn_gap <= self.base_spawn_gap,
            "min spawn gap must be at most the base spawn gap"
        );
        let largest = largest_wave_size() as i64;
        assert!(
            (1..=largest).contains(&self.max_wave_size),
            "max wave size must be between 1 and {largest}"
        );
        assert!(
            self.levels_per_wave_size >= 1,
            "levels per wave size must be at least 1"
        );
    }
}

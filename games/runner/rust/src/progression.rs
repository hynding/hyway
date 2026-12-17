use hyway_core::math::ramp::ramped_number;

use crate::game::GameState;

impl GameState {
    /// Difficulty level: one per `level_distance` travelled.
    #[must_use]
    pub fn level(&self) -> i64 {
        self.distance / self.options.level_distance
    }

    /// World units scrolled per tick; rises each level up to `max_speed`.
    #[must_use]
    pub fn speed(&self) -> i64 {
        let o = &self.options;
        ramped_number(o.base_speed, o.max_speed, o.speed_step, self.level())
    }

    /// Distance between waves; shrinks each level down to `min_spawn_gap`.
    #[must_use]
    pub fn spawn_gap(&self) -> i64 {
        let o = &self.options;
        ramped_number(
            o.base_spawn_gap,
            o.min_spawn_gap,
            -o.spawn_gap_step,
            self.level(),
        )
    }

    /// Most obstacles in the next wave; grows every `levels_per_wave_size` levels up to `max_wave_size`.
    #[must_use]
    pub fn wave_size(&self) -> i64 {
        let o = &self.options;
        ramped_number(1, o.max_wave_size, 1, self.level() / o.levels_per_wave_size)
    }
}

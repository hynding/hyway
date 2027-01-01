use crate::data_structures::arrays::weighted_index;
use crate::math::random::Rng;
use crate::math::statistics::softmax;

/// Changes the preferences of a state after an action turned out `amount` better than expected;
/// `getRaisedPreferences` in hyway/core.
pub(super) fn raise_preferences(preferences: &mut [f64], action: usize, amount: f64) {
    let chances = softmax(preferences);
    let pairs = preferences.iter_mut().zip(chances);
    for (other, (preference, chance)) in pairs.enumerate() {
        let taken = if other == action { 1.0 } else { 0.0 };
        *preference += amount * (taken - chance);
    }
}

/// An action drawn by the chances that the preferences of a state give; `getPreferredAction` in
/// hyway/core.
pub(super) fn preferred_action(preferences: &[f64], rng: &mut impl Rng) -> usize {
    weighted_index(&softmax(preferences), rng).unwrap_or(0)
}

/// Something that moves from state to state unseen, and shows a symbol at each (a hidden Markov
/// model). States and symbols are numbers from 0, and the chances in each row add up to 1.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct HiddenMarkovModel {
    /// The chance to start in each state.
    pub start: Vec<f64>,
    /// A row per state: the chance to go on to each state from it.
    pub transitions: Vec<Vec<f64>>,
    /// A row per state: the chance to show each symbol in it.
    pub emissions: Vec<Vec<f64>>,
}

impl HiddenMarkovModel {
    /// For each observation, the chance that each state shows it; `getSymbolChances` in hyway/core.
    ///
    /// # Panics
    /// When an observation is no symbol, with "observations must be symbols of the model".
    pub(super) fn symbol_chances(&self, observations: &[usize]) -> Vec<Vec<f64>> {
        let symbol_count = self.emissions.first().map_or(0, Vec::len);
        assert!(
            observations.iter().all(|&symbol| symbol < symbol_count),
            "observations must be symbols of the model"
        );
        let chances_of = |&symbol: &usize| self.emissions.iter().map(|row| row[symbol]).collect();
        observations.iter().map(chances_of).collect()
    }
}

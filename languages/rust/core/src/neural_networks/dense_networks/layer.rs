use std::ops::Range;

/// Where a layer is in a network; `Layer` in hyway/core.
#[derive(Clone, Copy, Debug)]
pub(super) struct Layer {
    pub(super) input_count: usize,
    pub(super) neuron_count: usize,
    /// Where its first weight is.
    start: usize,
}

impl Layer {
    /// The layers that have weights: all but the inputs; `getLayers` in hyway/core.
    pub(super) fn all(layer_sizes: &[usize]) -> Vec<Self> {
        let mut start = 0;
        let pairs = layer_sizes.windows(2);
        pairs
            .map(|sizes| {
                let layer = Self {
                    input_count: sizes[0],
                    neuron_count: sizes[1],
                    start,
                };
                start += layer.neuron_count * layer.row_length();
                layer
            })
            .collect()
    }

    /// How many weights a neuron has, its bias among them.
    pub(super) fn row_length(&self) -> usize {
        self.input_count + 1
    }

    /// Where the layer's weights are.
    pub(super) fn places(&self) -> Range<usize> {
        self.start..self.start + self.neuron_count * self.row_length()
    }
}

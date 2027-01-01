use crate::assertions::{assert_between, assert_positive};

/// How far each step of a descent goes.
#[derive(Clone, Copy, Debug)]
pub(super) struct Pace {
    learning_rate: f64,
    momentum: f64,
}

impl Pace {
    /// Panics when the learning rate is not above 0 or the momentum not from 0 to 1.
    pub(super) fn new(learning_rate: f64, momentum: f64) -> Self {
        assert_positive(learning_rate, "learning rate");
        assert_between(momentum, (0.0, 1.0), "momentum");
        Self {
            learning_rate,
            momentum,
        }
    }
}

/// A point on its way down, and the last step it took.
#[derive(Clone, Debug)]
pub(super) struct Motion {
    pub point: Vec<f64>,
    velocity: Vec<f64>,
}

impl Motion {
    pub(super) fn at_rest(point: &[f64]) -> Self {
        Self {
            point: point.to_vec(),
            velocity: vec![0.0; point.len()],
        }
    }

    /// Takes one step down a slope, which keeps some of the last step.
    pub(super) fn step(&mut self, gradient: &[f64], pace: Pace) {
        assert!(
            gradient.len() == self.point.len(),
            "the gradient must have as many numbers as the point"
        );
        for ((value, speed), slope) in self.point.iter_mut().zip(&mut self.velocity).zip(gradient) {
            *speed = pace.momentum * *speed - pace.learning_rate * slope;
            *value += *speed;
        }
    }
}

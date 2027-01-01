use std::collections::HashMap;

use super::MapNode;
use crate::data_structures::grids::{stepped_point, GridPoint};
use crate::math::count_as_number;
use crate::math::geometry::{nearest_index, point_between, squared_distance, Direction};

/// How much of a move the neighbours of the nearest node make.
const NEIGHBOUR_SHARE: f64 = 0.5;

/// A map that is still learning; `OpenMap` in hyway/core.
#[derive(Debug, Default)]
pub(super) struct OpenMap {
    places: Vec<GridPoint>,
    weights: Vec<Vec<f64>>,
    indices: HashMap<GridPoint, usize>,
    /// For each node, how far off it was for the samples nearest to it, all together.
    errors: Vec<f64>,
}

impl OpenMap {
    pub(super) fn into_nodes(self) -> Vec<MapNode> {
        let nodes = self.places.into_iter().zip(self.weights);
        nodes
            .map(|(place, weights)| MapNode { place, weights })
            .collect()
    }

    pub(super) fn add(&mut self, place: GridPoint, weights: Vec<f64>) {
        self.indices.insert(place, self.places.len());
        self.places.push(place);
        self.weights.push(weights);
        self.errors.push(0.0);
    }

    pub(super) fn forget_errors(&mut self) {
        self.errors.fill(0.0);
    }

    /// Moves the node nearest to a sample towards it, and its neighbours half as far; gives the node.
    pub(super) fn learn(&mut self, sample: &[f64], share: f64) -> usize {
        let nearest = nearest_index(&self.weights, sample).expect("a map has nodes");
        self.errors[nearest] += squared_distance(&self.weights[nearest], sample);
        self.pull(nearest, (sample, share));
        let neighbours = Direction::ALL.map(|side| self.neighbour(nearest, side));
        for neighbour in neighbours.into_iter().flatten() {
            self.pull(neighbour, (sample, share * NEIGHBOUR_SHARE));
        }
        nearest
    }

    /// When a node is off by more than `threshold`: grows new nodes on all free places around it, or,
    /// when there are none, hands half of its error on to its neighbours.
    pub(super) fn grow(&mut self, index: usize, threshold: f64) {
        let error = self.errors[index];
        if error <= threshold {
            return;
        }
        let neighbours = Direction::ALL.map(|side| (side, self.neighbour(index, side)));
        let taken: Vec<usize> = neighbours.iter().filter_map(|(_, index)| *index).collect();
        if taken.len() == neighbours.len() {
            self.errors[index] = error / 2.0;
            for neighbour in &taken {
                self.errors[*neighbour] += error / 2.0 / count_as_number(taken.len());
            }
            return;
        }
        for (side, _) in neighbours.iter().filter(|(_, index)| index.is_none()) {
            let weights = self.new_weights(index, *side);
            self.add(stepped_point(self.places[index], *side), weights);
        }
        self.errors[index] = 0.0;
    }

    fn pull(&mut self, index: usize, (sample, share): (&[f64], f64)) {
        self.weights[index] = point_between(&self.weights[index], sample, share);
    }

    fn neighbour(&self, index: usize, side: Direction) -> Option<usize> {
        let place = stepped_point(self.places[index], side);
        self.indices.get(&place).copied()
    }

    /// Goes on from a node as the map went there: from its neighbour on the other side, or any other.
    fn new_weights(&self, index: usize, side: Direction) -> Vec<f64> {
        let sides = [side.opposite()].into_iter().chain(Direction::ALL);
        let mut neighbours = sides.filter_map(|side| self.neighbour(index, side));
        let before = neighbours.next().expect("a node of a map has a neighbour");
        point_between(&self.weights[before], &self.weights[index], 2.0)
    }
}

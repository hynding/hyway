use std::collections::VecDeque;

use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::geometry::Direction;

use crate::board::{cell_at, cell_index, slide_path};
use crate::constants::DIRECTIONS;
use crate::Level;

/// A slide from one cell: the index of its direction, where it stops and the gems it passes, as bits.
struct Move {
    step: usize,
    to: usize,
    gems: usize,
}

/// A breadth-first search over (cell, collected gems). A node is `cell << gem_count | collected`;
/// `parent` is `None` for a node not reached yet, and the start is its own parent.
struct Search {
    moves: Vec<Vec<Move>>,
    gem_count: usize,
    parent: Vec<Option<usize>>,
    step: Vec<usize>,
}

fn gem_bits(gems: &[GridPoint], path: &[GridPoint]) -> usize {
    gems.iter()
        .enumerate()
        .filter(|(_, gem)| path.contains(gem))
        .fold(0, |bits, (bit, _)| bits | (1 << bit))
}

fn cell_moves(level: &Level, gems: &[GridPoint], cell: usize) -> Vec<Move> {
    let from = cell_at(cell, level.width);
    DIRECTIONS
        .iter()
        .enumerate()
        .filter_map(|(step, &direction)| {
            let path = slide_path(level, from, direction);
            path.last().map(|&last| Move {
                step,
                to: cell_index(last, level.width),
                gems: gem_bits(gems, &path),
            })
        })
        .collect()
}

impl Search {
    fn trace_path(&self, end: usize) -> Vec<Direction> {
        let mut path = Vec::new();
        let mut node = end;
        while let Some(parent) = self.parent[node].filter(|&parent| parent != node) {
            path.push(DIRECTIONS[self.step[node]]);
            node = parent;
        }
        path.reverse();
        path
    }

    /// Visits every unvisited neighbour of `node`; returns a node with every gem, or `None`.
    fn expand(&mut self, node: usize, queue: &mut VecDeque<usize>) -> Option<usize> {
        let all = (1 << self.gem_count) - 1;
        for index in 0..self.moves[node >> self.gem_count].len() {
            let next = {
                let next_move = &self.moves[node >> self.gem_count][index];
                (next_move.to << self.gem_count) | (node & all) | next_move.gems
            };
            if self.parent[next].is_some() {
                continue;
            }
            self.parent[next] = Some(node);
            self.step[next] = self.moves[node >> self.gem_count][index].step;
            if next & all == all {
                return Some(next);
            }
            queue.push_back(next);
        }
        None
    }
}

/// The fewest slides that collect every gem in `gems`, starting with the piece at `piece`; empty
/// when there are none and `None` when they can't all be collected. Ties go to the direction first
/// in `DIRECTIONS`.
pub fn solve(level: &Level, piece: GridPoint, gems: &[GridPoint]) -> Option<Vec<Direction>> {
    if gems.is_empty() {
        return Some(Vec::new());
    }
    let cells = level.width * level.height;
    let mut search = Search {
        moves: (0..cells)
            .map(|cell| cell_moves(level, gems, cell))
            .collect(),
        gem_count: gems.len(),
        parent: vec![None; cells << gems.len()],
        step: vec![0; cells << gems.len()],
    };
    let start = cell_index(piece, level.width) << gems.len();
    search.parent[start] = Some(start);
    let mut queue = VecDeque::from([start]);
    while let Some(node) = queue.pop_front() {
        if let Some(end) = search.expand(node, &mut queue) {
            return Some(search.trace_path(end));
        }
    }
    None
}

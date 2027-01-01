use crate::data_structures::graphs::require_node;

/// The greedy round trip: from `start` always on to the nearest place not visited yet, the lowest of
/// equally near ones. Quick to find and often a quarter longer than it has to be.
///
/// # Panics
/// When there is no such start, with "node 9 is outside a graph of 4 nodes".
#[must_use]
pub fn nearest_neighbour_tour(distances: &[Vec<f64>], start: usize) -> Vec<usize> {
    let mut place = require_node(start, distances.len());
    let mut tour = vec![place];
    let mut unvisited: Vec<usize> = (0..distances.len())
        .filter(|&other| other != start)
        .collect();
    while !unvisited.is_empty() {
        let row = &distances[place];
        let nearest = (0..unvisited.len())
            .reduce(|best, other| {
                if row[unvisited[other]] < row[unvisited[best]] {
                    other
                } else {
                    best
                }
            })
            .expect("a place is left");
        place = unvisited.remove(nearest);
        tour.push(place);
    }
    tour
}

use super::{nearest_neighbour_tour, tour_length, AntColonyOptions};
use crate::assertions::{assert_at_least, assert_between};
use crate::data_structures::arrays::weighted_index;
use crate::math::count_as_number;
use crate::math::random::Rng;
use crate::optimization::RatedState;

/// Places closer than this count as this far apart, so that nearness stays a number.
const LEAST_DISTANCE: f64 = 1e-9;

/// What an ant colony has found.
#[derive(Clone, Debug, PartialEq)]
pub struct AntColony {
    /// The shortest tour any ant has made; its cost is its length.
    pub best: RatedState<Vec<usize>>,
    /// How strong the trail between each two places is: a row per place.
    pub trails: Vec<Vec<f64>>,
}

fn nearness(distance: f64) -> f64 {
    1.0 / distance.max(LEAST_DISTANCE)
}

/// The tour one ant makes, by chance on to places that the pulls favour.
fn ant_tour(pulls: &[Vec<f64>], start: usize, rng: &mut impl Rng) -> Vec<usize> {
    let mut tour = vec![start];
    let mut is_visited = vec![false; pulls.len()];
    is_visited[start] = true;
    let mut place = start;
    while tour.len() < pulls.len() {
        let open: Vec<f64> = pulls[place]
            .iter()
            .zip(&is_visited)
            .map(|(&pull, &visited)| if visited { 0.0 } else { pull })
            .collect();
        // Pulls can shrink to nothing; the ant then goes on to the first place left.
        place = weighted_index(&open, rng)
            .or_else(|| is_visited.iter().position(|visited| !visited))
            .expect("a place is left");
        is_visited[place] = true;
        tour.push(place);
    }
    tour
}

impl AntColony {
    /// Ant colony optimization for the shortest round trip; `getAntColony` in hyway/core. Each round
    /// sends ants out from one place after another; they favour near places and strong trails, and
    /// leave a stronger trail the shorter their tour was. `distances` has a row per place, and is the
    /// same both ways.
    ///
    /// # Panics
    /// When there are no places or no ants, or the evaporation is not between 0 and 1.
    pub fn new(distances: &[Vec<f64>], options: AntColonyOptions, rng: &mut impl Rng) -> Self {
        assert_at_least(distances.len(), 1, "place count");
        let ant_count = options.ant_count.unwrap_or(distances.len());
        assert_at_least(ant_count, 1, "ant count");
        assert_between(options.evaporation, (0.0, 1.0), "evaporation");
        let weighted = |&distance: &f64| nearness(distance).powf(options.nearness_weight);
        let nearnesses: Vec<Vec<f64>> = distances
            .iter()
            .map(|row| row.iter().map(weighted).collect())
            .collect();
        let mut colony = Self::untried(distances, ant_count);
        for _ in 0..options.round_count {
            let pulls = colony.pulls(&nearnesses, options.trail_weight);
            let tours: Vec<_> = (0..ant_count)
                .map(|ant| {
                    let state = ant_tour(&pulls, ant % distances.len(), rng);
                    RatedState {
                        cost: tour_length(distances, &state),
                        state,
                    }
                })
                .collect();
            colony.mark(&tours, options.evaporation);
        }
        colony
    }

    /// A colony that knows the greedy tour, with trails as strong as if every ant had made it.
    fn untried(distances: &[Vec<f64>], ant_count: usize) -> Self {
        let state = nearest_neighbour_tour(distances, 0);
        let cost = tour_length(distances, &state);
        let trail = count_as_number(ant_count) / cost.max(LEAST_DISTANCE);
        Self {
            best: RatedState { state, cost },
            trails: vec![vec![trail; distances.len()]; distances.len()],
        }
    }

    /// How strongly each place draws an ant to each other.
    fn pulls(&self, nearnesses: &[Vec<f64>], trail_weight: f64) -> Vec<Vec<f64>> {
        let pull = |(trail, near): (&f64, &f64)| trail.powf(trail_weight) * near;
        self.trails
            .iter()
            .zip(nearnesses)
            .map(|(trails, near)| trails.iter().zip(near).map(pull).collect())
            .collect()
    }

    /// Lets some of each trail fade, marks every ant's tour, short ones the most, and keeps the best.
    fn mark(&mut self, tours: &[RatedState<Vec<usize>>], evaporation: f64) {
        for trail in self.trails.iter_mut().flatten() {
            *trail *= 1.0 - evaporation;
        }
        for tour in tours {
            let mark = nearness(tour.cost);
            for (&place, &next) in tour.state.iter().zip(tour.state.iter().cycle().skip(1)) {
                self.trails[place][next] += mark;
                self.trails[next][place] += mark;
            }
            if tour.cost < self.best.cost {
                self.best.clone_from(tour);
            }
        }
    }
}

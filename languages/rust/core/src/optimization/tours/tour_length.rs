/// How long a round trip through the places of `tour` is, back to the first. `distances` has a row
/// per place, with the way from it to each.
///
/// # Panics
/// When `distances` has no row or column for a place.
#[must_use]
pub fn tour_length(distances: &[Vec<f64>], tour: &[usize]) -> f64 {
    let next_places = tour.iter().cycle().skip(1);
    tour.iter()
        .zip(next_places)
        .fold(0.0, |length, (&place, &next)| {
            length + distances[place][next]
        })
}

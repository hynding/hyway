/// The Gini impurity of amounts that add up to `total`, one per label; 0 when there is nothing.
pub(crate) fn share_impurity(amounts: impl IntoIterator<Item = f64>, total: f64) -> f64 {
    if total <= 0.0 {
        return 0.0;
    }
    let sum_of_squares = amounts.into_iter().fold(0.0, |sum, amount| {
        let share = amount / total;
        sum + share * share
    });
    1.0 - sum_of_squares
}

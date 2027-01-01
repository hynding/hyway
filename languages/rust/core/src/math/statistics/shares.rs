/// Each amount as its share of them all, or `None` when they add up to 0; `getShares` in hyway/core.
#[must_use]
pub fn shares(amounts: &[f64]) -> Option<Vec<f64>> {
    let total = amounts.iter().fold(0.0, |sum, amount| sum + amount);
    (total != 0.0).then(|| amounts.iter().map(|amount| amount / total).collect())
}

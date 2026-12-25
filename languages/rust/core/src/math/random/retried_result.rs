/// The first result an attempt gives, trying at most `attempts` times; `None` when none gives one.
/// For building something at random that does not always work out.
pub fn retried_result<T>(attempts: usize, mut attempt: impl FnMut() -> Option<T>) -> Option<T> {
    (0..attempts).find_map(|_| attempt())
}

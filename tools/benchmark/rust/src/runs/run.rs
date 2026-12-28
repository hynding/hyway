/// One line of the benchmark.
pub struct Run {
    pub name: String,
    /// Makes some calls and returns how many it made.
    pub calls: Box<dyn FnMut() -> u32>,
}

impl Run {
    pub fn new(name: impl Into<String>, calls: impl FnMut() -> u32 + 'static) -> Self {
        Self {
            name: name.into(),
            calls: Box::new(calls),
        }
    }
}

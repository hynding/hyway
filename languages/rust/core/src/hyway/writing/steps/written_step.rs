/// One step as a language writes it. Only the body is code that names things.
#[derive(Debug)]
pub struct WrittenStep {
    /// The lines that open its definition: the sentence and what it takes.
    pub header: Vec<String>,
    pub body: Vec<String>,
}

impl WrittenStep {
    /// The body of every step, one line under the other.
    pub fn bodies(steps: &[Self]) -> String {
        let lines: Vec<&str> = steps
            .iter()
            .flat_map(|step| &step.body)
            .map(String::as_str)
            .collect();
        lines.join("\n")
    }

    /// The lines that open every step, one under the other.
    pub fn headers(steps: &[Self]) -> String {
        let lines: Vec<&str> = steps
            .iter()
            .flat_map(|step| &step.header)
            .map(String::as_str)
            .collect();
        lines.join("\n")
    }

    /// The whole step, which `end` closes.
    pub fn text(&self, end: &str) -> String {
        let lines = self.header.iter().chain(&self.body).map(String::as_str);
        let lines: Vec<&str> = lines.chain(std::iter::once(end)).collect();
        lines.join("\n")
    }
}

/// A file of blocks with an empty line between each; a block with nothing in it is left out.
pub fn block_text(blocks: &[String]) -> String {
    let blocks: Vec<&str> = blocks
        .iter()
        .map(String::as_str)
        .filter(|block| !block.is_empty())
        .collect();
    if blocks.is_empty() {
        return String::new();
    }
    format!("{}\n", blocks.join("\n\n"))
}

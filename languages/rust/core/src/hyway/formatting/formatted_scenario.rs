use super::INDENT;
use crate::hyway::parsing::depth;

const TEXT_MARKS: [&str; 2] = ["\"\"\"", "```"];

/// How far a text between marks moves: from the depth its opening mark had to the one it gets.
struct Shift {
    from: usize,
    to: usize,
}

/// Scenarios as far as they are written.
#[derive(Default)]
struct Scenario {
    written: Vec<String>,
    /// The depth of the latest line and of each one it stands under.
    depths: Vec<usize>,
    /// Set inside a text between marks.
    shift: Option<Shift>,
}

impl Scenario {
    /// Adds a line outside any text, four spaces deeper than the one it stands under.
    fn add_line(&mut self, line: &str) {
        let said = line.trim();
        let from = depth(line);
        self.depths.retain(|above| *above < from);
        let indent = INDENT.repeat(self.depths.len());
        self.depths.push(from);
        self.written.push(format!("{indent}{said}"));
        if is_mark(said) {
            let to = indent.len();
            self.shift = Some(Shift { from, to });
        }
    }

    /// Adds a line of the text between marks, which keeps how deep it is under them.
    fn add_text_line(&mut self, line: &str, &Shift { from, to }: &Shift) {
        let moved = (depth(line) + to).saturating_sub(from);
        self.written.push(if line.is_empty() {
            String::new()
        } else {
            format!("{}{}", " ".repeat(moved), line.trim_start())
        });
    }

    fn add(&mut self, line: &str) {
        if let Some(shift) = self.shift.take() {
            self.add_text_line(line, &shift);
            self.shift = (!is_mark(line.trim())).then_some(shift);
        } else if !line.trim().is_empty() {
            self.add_line(line);
        } else if self.written.last().is_none_or(|last| !last.is_empty()) {
            self.written.push(String::new());
        }
    }
}

fn is_mark(said: &str) -> bool {
    TEXT_MARKS.iter().any(|mark| said.starts_with(mark))
}

/// Scenarios with each level four spaces deeper than the one above it, one blank line where there are
/// more, and no spaces at a line's end. A text between `"""` lines moves with them and is otherwise
/// kept.
pub fn formatted_scenario(text: &str) -> String {
    let mut scenario = Scenario::default();
    for line in text.split('\n') {
        scenario.add(line);
    }
    scenario.written.join("\n")
}
